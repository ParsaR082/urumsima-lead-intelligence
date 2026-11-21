import { projectSourceRegistry } from "../src/modules/project-discovery/adapters/registry";
import prisma from "../src/lib/db/prisma";

async function main() {
  console.log("Starting master sources catalog database synchronization...");
  const synced = await projectSourceRegistry.syncDatabaseConfigs();
  console.log(`Synchronization finished. Synced: ${synced}`);

  const total = await prisma.sourceMonitoringConfig.count();
  console.log(`Total sourceMonitoringConfig rows in DB: ${total}`);

  // Query counts by category
  const categories = await prisma.sourceMonitoringConfig.groupBy({
    by: ["category"],
    _count: true,
  });
  console.log("Sources by category:", categories);

  const sample = await prisma.sourceMonitoringConfig.findMany({
    take: 5,
    select: {
      sourceKey: true,
      sourceName: true,
      category: true,
      enabled: true,
      pollIntervalSeconds: true,
    },
  });
  console.log("Sample sources:", sample);
}

main()
  .catch((e) => {
    console.error("Sync error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

