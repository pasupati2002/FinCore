
import {
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
} from "@jest/globals";

import prisma from "../src/database";
import {
  createTransfer,
  TransferError,
} from "../src/services/transfer";
import { Prisma } from "@prisma/client";
import { randomUUID } from "crypto";

describe("FinCore Transfer Consistency", () => {
  let userId: string;
  let sourceWalletId: string;
  let destinationWalletId: string;

  const idempotencyPrefix = `test-${randomUUID()}`;

  beforeAll(async () => {
    const user = await prisma.user.create({
      data: {
        fullName: "FinCore Transfer Test",
        email: `transfer-${randomUUID()}@fincore.local`,
        password: "synthetic-test-hash",
        role: "CUSTOMER",
      },
    });

    userId = user.id;

    const source = await prisma.wallet.create({
      data: {
        userId,
        walletNumber: `TEST-SRC-${randomUUID()}`,
        balance: new Prisma.Decimal("1000.00"),
      },
    });

    const destination = await prisma.wallet.create({
      data: {
        userId,
        walletNumber: `TEST-DST-${randomUUID()}`,
        balance: new Prisma.Decimal("100.00"),
      },
    });

    sourceWalletId = source.id;
    destinationWalletId = destination.id;
  });

  afterAll(async () => {
    if (userId) {
      await prisma.auditLog.deleteMany({
        where: { userId },
      });

      const wallets = await prisma.wallet.findMany({
        where: { userId },
        select: { id: true },
      });

      const walletIds = wallets.map((wallet) => wallet.id);

      const journals = await prisma.journalEntry.findMany({
        where: {
          transfer: {
            OR: [
              { sourceWalletId: { in: walletIds } },
              { destinationWalletId: { in: walletIds } },
            ],
          },
        },
        select: { id: true },
      });

      const journalIds = journals.map((journal) => journal.id);

      await prisma.ledgerEntry.deleteMany({
        where: { journalEntryId: { in: journalIds } },
      });

      await prisma.journalEntry.deleteMany({
        where: { id: { in: journalIds } },
      });

      await prisma.transfer.deleteMany({
        where: {
          OR: [
            { sourceWalletId: { in: walletIds } },
            { destinationWalletId: { in: walletIds } },
          ],
        },
      });

      await prisma.ledgerAccount.deleteMany({
        where: { walletId: { in: walletIds } },
      });

      await prisma.wallet.deleteMany({
        where: { userId },
      });

      await prisma.user.delete({
        where: { id: userId },
      });
    }

    await prisma.$disconnect();
  });

  it("completes a transfer and creates balanced ledger entries", async () => {
    const result = await createTransfer({
      sourceWalletId,
      destinationWalletId,
      createdById: userId,
      amount: "100.00",
      idempotencyKey: `${idempotencyPrefix}-success`,
    });

    expect(result.duplicate).toBe(false);
    expect(result.transfer.status).toBe("COMPLETED");

    const [source, destination] = await Promise.all([
      prisma.wallet.findUniqueOrThrow({
        where: { id: sourceWalletId },
      }),
      prisma.wallet.findUniqueOrThrow({
        where: { id: destinationWalletId },
      }),
    ]);

    expect(source.balance.toString()).toBe("900");
    expect(destination.balance.toString()).toBe("200");

    const journal = await prisma.journalEntry.findUniqueOrThrow({
      where: { transferId: result.transfer.id },
      include: { entries: true },
    });

    const debits = journal.entries.reduce(
      (sum, entry) => sum.plus(entry.debit),
      new Prisma.Decimal(0)
    );

    const credits = journal.entries.reduce(
      (sum, entry) => sum.plus(entry.credit),
      new Prisma.Decimal(0)
    );

    expect(journal.entries).toHaveLength(2);
    expect(debits.equals(credits)).toBe(true);
    expect(debits.toString()).toBe("100");
  });

  it("returns the existing transfer for a duplicate request", async () => {
    const input = {
      sourceWalletId,
      destinationWalletId,
      createdById: userId,
      amount: "50.00",
      idempotencyKey: `${idempotencyPrefix}-duplicate`,
    };

    const first = await createTransfer(input);
    const second = await createTransfer(input);

    expect(first.duplicate).toBe(false);
    expect(second.duplicate).toBe(true);
    expect(second.transfer.id).toBe(first.transfer.id);

    const source = await prisma.wallet.findUniqueOrThrow({
      where: { id: sourceWalletId },
    });

    expect(source.balance.toString()).toBe("850");
  });

  it("rejects reuse of an idempotency key with different details", async () => {
    const input = {
      sourceWalletId,
      destinationWalletId,
      createdById: userId,
      amount: "10.00",
      idempotencyKey: `${idempotencyPrefix}-conflict`,
    };

    await createTransfer(input);

    await expect(
      createTransfer({
        ...input,
        amount: "20.00",
      })
    ).rejects.toMatchObject({
      statusCode: 409,
    });
  });

  it("rejects insufficient funds without changing balances", async () => {
    const before = await prisma.wallet.findUniqueOrThrow({
      where: { id: sourceWalletId },
    });

    await expect(
      createTransfer({
        sourceWalletId,
        destinationWalletId,
        createdById: userId,
        amount: "999999.00",
        idempotencyKey: `${idempotencyPrefix}-insufficient`,
      })
    ).rejects.toThrow(TransferError);

    const after = await prisma.wallet.findUniqueOrThrow({
      where: { id: sourceWalletId },
    });

    expect(after.balance.equals(before.balance)).toBe(true);
  });

  it("allows only one concurrent transfer to spend the available balance", async () => {
    // The source has 840 after the earlier successful test transfers.
    // Two simultaneous requests each attempt to transfer 600.
    const results = await Promise.allSettled([
      createTransfer({
        sourceWalletId,
        destinationWalletId,
        createdById: userId,
        amount: "600.00",
        idempotencyKey: `${idempotencyPrefix}-concurrent-1`,
      }),
      createTransfer({
        sourceWalletId,
        destinationWalletId,
        createdById: userId,
        amount: "600.00",
        idempotencyKey: `${idempotencyPrefix}-concurrent-2`,
      }),
    ]);

    const successful = results.filter(
      (result) => result.status === "fulfilled"
    );

    const rejected = results.filter(
      (result) => result.status === "rejected"
    );

    expect(successful).toHaveLength(1);
    expect(rejected).toHaveLength(1);

    const source = await prisma.wallet.findUniqueOrThrow({
      where: { id: sourceWalletId },
    });

    expect(source.balance.toString()).toBe("240");
    expect(source.balance.gte(0)).toBe(true);
  });
});
