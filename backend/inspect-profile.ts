import "dotenv/config";
import prisma from "./src/database";

async function main() {
  const user = await prisma.user.findUnique({
    where: { email: "test.customer2@fincore.local" },
    include: { customer: true }
  });

  console.log(JSON.stringify(user, null, 2));
}

main().finally(() => prisma.$disconnect());
