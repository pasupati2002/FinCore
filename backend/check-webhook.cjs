require("dotenv").config();
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  const events = await prisma.webhookEvent.findMany({
    where: {
      provider: "SANDBOX",
      providerEventId: "evt_fincore_demo_001"
    },
    select: {
      id: true,
      provider: true,
      providerEventId: true,
      status: true
    }
  });

  console.log("Matching database records:", events.length);
  console.log(events);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
