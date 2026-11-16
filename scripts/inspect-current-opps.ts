import prisma from "@/lib/db/prisma";

async function main() {
  const opps = await prisma.opportunity.findMany({
    include: { projectListing: true },
    orderBy: { createdAt: "desc" },
  });

  console.log("Total opportunities in DB right now:", opps.length);

  const bySource: Record<string, number> = {};
  const byType: Record<string, number> = {};
  const byStatus: Record<string, number> = {};
  const byIntent: Record<string, number> = {};

  for (const o of opps) {
    const src = o.projectListing?.sourcePlatform || "unknown";
    const intent = o.projectListing?.intentType || "none";
    bySource[src] = (bySource[src] || 0) + 1;
    byType[o.type] = (byType[o.type] || 0) + 1;
    byStatus[o.status] = (byStatus[o.status] || 0) + 1;
    byIntent[intent] = (byIntent[intent] || 0) + 1;
  }

  console.log("\nBy Source:", bySource);
  console.log("By Type:", byType);
  console.log("By Status:", byStatus);
  console.log("By Intent:", byIntent);

  console.log("\nLatest 10 Opportunities:");
  for (const o of opps.slice(0, 10)) {
    console.log(`- [${o.projectListing?.sourcePlatform}] [${o.projectListing?.intentType}] [Score: ${o.scoreOverall}] ${o.title} (Status: ${o.status})`);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());

