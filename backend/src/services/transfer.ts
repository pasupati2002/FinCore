
import { randomUUID } from "crypto";
import { Prisma } from "@prisma/client";
import prisma from "../database";

export class TransferError extends Error {
  constructor(
    message: string,
    public statusCode: number
  ) {
    super(message);
    this.name = "TransferError";
  }
}

interface TransferInput {
  sourceWalletId: string;
  destinationWalletId: string;
  createdById: string;
  amount: string;
  idempotencyKey: string;
}

function isSameRequest(
  existing: {
    sourceWalletId: string;
    destinationWalletId: string;
    createdById: string;
    amount: Prisma.Decimal;
  },
  input: {
    sourceWalletId: string;
    destinationWalletId: string;
    createdById: string;
    amount: Prisma.Decimal;
  }
) {
  return (
    existing.sourceWalletId === input.sourceWalletId &&
    existing.destinationWalletId === input.destinationWalletId &&
    existing.createdById === input.createdById &&
    existing.amount.equals(input.amount)
  );
}

export async function createTransfer(input: TransferInput) {
  const {
    sourceWalletId,
    destinationWalletId,
    createdById,
    amount,
    idempotencyKey,
  } = input;

  if (
    !sourceWalletId ||
    !destinationWalletId ||
    !createdById ||
    !idempotencyKey
  ) {
    throw new TransferError(
      "Required transfer details are missing",
      400
    );
  }

  if (idempotencyKey.length > 128) {
    throw new TransferError("Invalid idempotency key", 400);
  }

  if (sourceWalletId === destinationWalletId) {
    throw new TransferError(
      "Cannot transfer to the same wallet",
      400
    );
  }

  if (!/^\d{1,16}(\.\d{1,2})?$/.test(amount)) {
    throw new TransferError("Invalid transfer amount", 400);
  }

  const transferAmount = new Prisma.Decimal(amount);

  if (transferAmount.lte(0)) {
    throw new TransferError(
      "Transfer amount must be greater than zero",
      400
    );
  }

  try {
    return await prisma.$transaction(
      async (tx) => {
        const existingTransfer = await tx.transfer.findUnique({
          where: { idempotencyKey },
          include: {
            journal: {
              include: {
                entries: true,
              },
            },
          },
        });

        if (existingTransfer) {
          if (
            !isSameRequest(existingTransfer, {
              sourceWalletId,
              destinationWalletId,
              createdById,
              amount: transferAmount,
            })
          ) {
            throw new TransferError(
              "Idempotency key has already been used for a different request",
              409
            );
          }

          return {
            transfer: existingTransfer,
            duplicate: true,
          };
        }

        // Lock both wallets in a consistent order to avoid
        // concurrent transfers spending the same balance.
        const walletIds = [
          sourceWalletId,
          destinationWalletId,
        ].sort();

        await tx.$queryRaw(
          Prisma.sql`
            SELECT id
            FROM "Wallet"
            WHERE id IN (${Prisma.join(walletIds)})
            ORDER BY id
            FOR UPDATE
          `
        );

        // Recheck after acquiring the wallet locks.
        const repeatedTransfer = await tx.transfer.findUnique({
          where: { idempotencyKey },
          include: {
            journal: {
              include: {
                entries: true,
              },
            },
          },
        });

        if (repeatedTransfer) {
          if (
            !isSameRequest(repeatedTransfer, {
              sourceWalletId,
              destinationWalletId,
              createdById,
              amount: transferAmount,
            })
          ) {
            throw new TransferError(
              "Idempotency key has already been used for a different request",
              409
            );
          }

          return {
            transfer: repeatedTransfer,
            duplicate: true,
          };
        }

        const sourceWallet = await tx.wallet.findUnique({
          where: { id: sourceWalletId },
        });

        const destinationWallet = await tx.wallet.findUnique({
          where: { id: destinationWalletId },
        });

        if (!sourceWallet || !destinationWallet) {
          throw new TransferError("Wallet not found", 404);
        }

        if (sourceWallet.userId !== createdById) {
          throw new TransferError(
            "You are not authorized to use this source wallet",
            403
          );
        }

        if (
          sourceWallet.status !== "ACTIVE" ||
          destinationWallet.status !== "ACTIVE"
        ) {
          throw new TransferError(
            "Both wallets must be active",
            400
          );
        }

        if (sourceWallet.currency !== destinationWallet.currency) {
          throw new TransferError(
            "Wallet currencies do not match",
            400
          );
        }

        if (sourceWallet.balance.lt(transferAmount)) {
          throw new TransferError(
            "Insufficient wallet balance",
            400
          );
        }

        // Update balances atomically.
        await tx.wallet.update({
          where: { id: sourceWalletId },
          data: {
            balance: {
              decrement: transferAmount,
            },
          },
        });

        await tx.wallet.update({
          where: { id: destinationWalletId },
          data: {
            balance: {
              increment: transferAmount,
            },
          },
        });

        const transfer = await tx.transfer.create({
          data: {
            reference: `FC-${randomUUID()}`,
            idempotencyKey,
            sourceWalletId,
            destinationWalletId,
            createdById,
            amount: transferAmount,
            currency: sourceWallet.currency,
            status: "COMPLETED",
          },
        });

        const sourceAccount = await tx.ledgerAccount.upsert({
          where: {
            code: `WALLET:${sourceWalletId}`,
          },
          update: {},
          create: {
            code: `WALLET:${sourceWalletId}`,
            name: `Wallet ${sourceWallet.walletNumber}`,
            type: "LIABILITY",
            currency: sourceWallet.currency,
            walletId: sourceWalletId,
          },
        });

        const destinationAccount = await tx.ledgerAccount.upsert({
          where: {
            code: `WALLET:${destinationWalletId}`,
          },
          update: {},
          create: {
            code: `WALLET:${destinationWalletId}`,
            name: `Wallet ${destinationWallet.walletNumber}`,
            type: "LIABILITY",
            currency: destinationWallet.currency,
            walletId: destinationWalletId,
          },
        });

        const journal = await tx.journalEntry.create({
          data: {
            transferId: transfer.id,
            description: `Wallet transfer ${transfer.reference}`,
          },
        });

        await tx.ledgerEntry.createMany({
          data: [
            {
              journalEntryId: journal.id,
              accountId: sourceAccount.id,
              debit: transferAmount,
              credit: new Prisma.Decimal(0),
            },
            {
              journalEntryId: journal.id,
              accountId: destinationAccount.id,
              debit: new Prisma.Decimal(0),
              credit: transferAmount,
            },
          ],
        });

        await tx.auditLog.create({
          data: {
            userId: createdById,
            action: "TRANSFER_COMPLETED",
            entity: "Transfer",
            entityId: transfer.id,
            details: {
              reference: transfer.reference,
              sourceWalletId,
              destinationWalletId,
              amount: transferAmount.toFixed(2),
              currency: sourceWallet.currency,
            },
          },
        });

        // Return the complete record, including persisted ledger entries.
        const completeTransfer = await tx.transfer.findUniqueOrThrow({
          where: { id: transfer.id },
          include: {
            journal: {
              include: {
                entries: true,
              },
            },
          },
        });

        return {
          transfer: completeTransfer,
          duplicate: false,
        };
      },
      {
        maxWait: 5000,
        timeout: 15000,
      }
    );
  } catch (error) {
    // A concurrent request may insert the same unique idempotency key
    // while this transaction is running. Retrieve the committed record.
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const existingTransfer = await prisma.transfer.findUnique({
        where: { idempotencyKey },
        include: {
          journal: {
            include: {
              entries: true,
            },
          },
        },
      });

      if (!existingTransfer) {
        throw error;
      }

      if (
        !isSameRequest(existingTransfer, {
          sourceWalletId,
          destinationWalletId,
          createdById,
          amount: transferAmount,
        })
      ) {
        throw new TransferError(
          "Idempotency key has already been used for a different request",
          409
        );
      }

      return {
        transfer: existingTransfer,
        duplicate: true,
      };
    }

    throw error;
  }
}
