import prisma from "@/lib/db/prisma";

async function main() {
  await prisma.sourceMonitoringConfig.updateMany({
    where: { sourceKey: "arbeitnow-projects" },
    data: { enabled: false },
  });
  console.log("Successfully disabled arbeitnow-projects (corporate employment job board).");
}

main().catch(console.error).finally(() => prisma.$disconnect());

