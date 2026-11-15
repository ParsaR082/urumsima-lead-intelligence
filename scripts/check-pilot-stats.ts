import prisma from "../src/lib/db/prisma";

async function check() {
  const opps = await prisma.opportunity.findMany({
    where: { campaigns: { some: { campaign: { name: { contains: "GERMANY_PILOT" } } } } },
    include: { businessLead: true },
  });

  const emailStats: Record<string, number> = {};
  const phoneStats: Record<string, number> = {};
  const postalStats: Record<string, number> = {};
  const qualityStats: Record<string, number> = {};
  const geoStats: Record<string, number> = {};
  const statusStats: Record<string, number> = {};

  for (const opp of opps) {
    const tags = (opp.tags as string[]) || [];
    const q = tags.find((t) => t.startsWith("QUALITY:"))?.split(":")[1] || "UNKNOWN";
    const em = tags.find((t) => t.startsWith("ELIGIBILITY:EMAIL:"))?.split(":")[2] || "UNKNOWN";
    const ph = tags.find((t) => t.startsWith("ELIGIBILITY:PHONE:"))?.split(":")[2] || "UNKNOWN";
    const po = tags.find((t) => t.startsWith("ELIGIBILITY:POSTAL:"))?.split(":")[2] || "UNKNOWN";
    const geo = tags.find((t) => t.startsWith("GEO_VALIDATION:"))?.split(":")[1] || "UNKNOWN";

    emailStats[em] = (emailStats[em] || 0) + 1;
    phoneStats[ph] = (phoneStats[ph] || 0) + 1;
    postalStats[po] = (postalStats[po] || 0) + 1;
    qualityStats[q] = (qualityStats[q] || 0) + 1;
    geoStats[geo] = (geoStats[geo] || 0) + 1;
    statusStats[opp.status] = (statusStats[opp.status] || 0) + 1;
  }

  console.log("Total Pilot Opportunities in DB:", opps.length);
  console.log("Quality:", qualityStats);
  console.log("Email Eligibility:", emailStats);
  console.log("Phone Eligibility:", phoneStats);
  console.log("Postal Eligibility:", postalStats);
  console.log("Geographic Validation:", geoStats);
  console.log("Status:", statusStats);
}

check().then(() => process.exit(0)).catch((err) => {
  console.error(err);
  process.exit(1);
});

