import { projectSourceRegistry } from '../src/modules/project-discovery/adapters/registry';
import prisma from '../src/lib/db/prisma';

async function testSync() {
  console.log('Syncing database configs for all registered adapters...');
  const syncedCount = await projectSourceRegistry.syncDatabaseConfigs();
  console.log(`Synced ${syncedCount} sources.`);

  const configs = await prisma.sourceMonitoringConfig.findMany({
    select: {
      sourceKey: true,
      sourceName: true,
      category: true,
      enabled: true,
      pollIntervalSeconds: true,
    }
  });
  console.log('\n--- Active Monitoring Configurations in DB ---');
  console.table(configs);

  await prisma.$disconnect();
  process.exit(0);
}

testSync().catch(err => {
  console.error('Sync error:', err);
  process.exit(1);
});

