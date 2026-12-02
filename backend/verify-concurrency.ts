
import prisma from "./src/database";

async function main() {
  const sourceWalletId = "2795418d-44d6-4eab-990d-4eeed8f55ecc";
  const destinationWalletId = "a2789719-7aa6-43cb-ab27-50b8e904dddc";

  const [source, destination, transfers] = await Promise.all([
    prisma.wallet.findUnique({ where: { id: sourceWalletId } }),
    prisma.wallet.findUnique({ where: { id: destinationWalletId } }),
    prisma.transfer.findMany({
      where: {
        idempotencyKey: {
          in: [
            "fincore-concurrent-001",
            "fincore-concurrent-002",
          ],
        },
      },
    }),
  ]);

  console.log("CONCURRENT TRANSFER VERIFICATION");
  console.log({
    sourceBalance: source?.balance.toString(),
    destinationBalance: destination?.balance.toString(),
    successfulTransfers: transfers.filter(
      (transfer) => transfer.status === "COMPLETED"
    ).length,
    recordedTransfers: transfers.length,
    sourceNeverNegative:
      source !== null && source !== undefined &&
      source.balance.gte(0),
  });
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
