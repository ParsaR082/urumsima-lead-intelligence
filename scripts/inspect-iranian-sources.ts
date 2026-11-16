import prisma from '../src/lib/db/prisma';

async function main() {
  const sources = ['divar-projects', 'karlancer-telegram', 'ponisha-telegram'];
  
  const discovered = await prisma.discoveredListing.count({
    where: { sourceKey: { in: sources } },
  });

  const opps = await prisma.opportunity.count({
    where: {
      projectListing: {
        sourcePlatform: { in: sources },
      },
    },
  });

  const configs = await prisma.sourceMonitoringConfig.count({
    where: { sourceKey: { in: sources } },
  });

  console.log('Iranian Sources in DB Verification:', {
    discoveredRemaining: discovered,
    opportunitiesRemaining: opps,
    configsRemaining: configs,
  });
}

main().finally(() => prisma.$disconnect());
