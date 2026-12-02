
import prisma from "./src/database";

async function main() {
  const sourceWalletId = "2795418d-44d6-4eab-990d-4eeed8f55ecc";
  const destinationWalletId = "0c9f18e9-4147-445d-aec4-d15811d6697e";

  const [source, destination, transfer] = await Promise.all([
    prisma.wallet.findUnique({
      where: { id: sourceWalletId },
    }),
    prisma.wallet.findUnique({
      where: { id: destinationWalletId },
    }),
    prisma.transfer.findUnique({
      where: { idempotencyKey: "fincore-transfer-test-001" },
      include: {
        journal: {
          include: {
            entries: true,
          },
        },
      },
    }),
  ]);

  if (!source || !destination || !transfer?.journal) {
    throw new Error("Wallet or transfer record not found.");
  }

  const totalDebits = transfer.journal.entries.reduce(
    (total, entry) => total.plus(entry.debit),
    new (await import("@prisma/client")).Prisma.Decimal(0)
  );

  const totalCredits = transfer.journal.entries.reduce(
    (total, entry) => total.plus(entry.credit),
    new (await import("@prisma/client")).Prisma.Decimal(0)
  );

  console.log("TRANSFER VERIFICATION");
  console.log({
    transferStatus: transfer.status,
    transferAmount: transfer.amount.toString(),
    sourceWalletBalance: source.balance.toString(),
    destinationWalletBalance: destination.balance.toString(),
    totalDebits: totalDebits.toString(),
    totalCredits: totalCredits.toString(),
    ledgerBalanced: totalDebits.equals(totalCredits),
    walletBalancesCorrect:
      source.balance.equals("900.00") &&
      destination.balance.equals("200.00"),
  });
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
