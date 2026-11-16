import prisma from '../src/lib/db/prisma';

async function main() {
  const opps = await prisma.opportunity.findMany({
    include: { projectListing: true },
  });

  const sourceCounts: Record<string, number> = {};
  for (const o of opps) {
    const s = o.projectListing?.sourcePlatform || o.type;
    sourceCounts[s] = (sourceCounts[s] || 0) + 1;
  }

  console.log('Real Opportunities Breakdown in DB:', {
    total: opps.length,
    bySource: sourceCounts,
  });
}

main().finally(() => prisma.$disconnect());

