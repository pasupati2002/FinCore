
import prisma from "./src/database";
import { Prisma } from "@prisma/client";

async function main() {
  const userId = "e4bb8480-3971-45b2-9a22-acaf4295a511";

  const destination = await prisma.wallet.create({
    data: {
      userId,
      walletNumber: `FC-CON-${Date.now()}`,
      balance: new Prisma.Decimal("0.00"),
    },
  });

  console.log("Concurrency test wallet created:");
  console.log({
    destinationWalletId: destination.id,
    destinationBalance: destination.balance.toString(),
  });
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
