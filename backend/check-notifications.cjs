require("dotenv").config();
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  const notifications = await prisma.notification.findMany({
    where: {
      webhookEvent: {
        providerEventId: "evt_fincore_demo_002"
      }
    },
    select: {
      id: true,
      channel: true,
      recipient: true,
      status: true,
      message: true
    }
  });

  console.log("Notification records:", notifications.length);
  console.log(notifications);
}

main().catch(console.error).finally(() => prisma.$disconnect());
