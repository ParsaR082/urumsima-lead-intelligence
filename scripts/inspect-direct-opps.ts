import prisma from "../src/lib/db/prisma";

async function main() {
  const directOpps = await prisma.opportunity.findMany({
    where: {
      hasDirectContact: true,
      status: { not: "ARCHIVED" },
    },
    include: { projectListing: true, contacts: true },
    take: 20,
    orderBy: { createdAt: "desc" },
  });

  console.log(`\n==================================================`);
  console.log(`Total Active Direct Contact Opportunities: ${directOpps.length}`);
  console.log(`==================================================\n`);

  for (const o of directOpps) {
    console.log(`--------------------------------------------------`);
    console.log(`[ID]: ${o.id}`);
    console.log(`[Title]: ${o.title}`);
    console.log(`[Source Platform]: ${o.projectListing?.sourcePlatform || "Unknown"}`);
    console.log(`[Country / City]: ${o.countryCode || "GLOBAL"} / ${o.city || "All"}`);
    console.log(`[Primary Contact]: ${o.primaryContactMethod} -> ${o.primaryContactValue}`);
    console.log(`[All Contacts]: ${JSON.stringify(o.contacts.map((c) => ({ type: c.type, value: c.value })))}`);
    console.log(`[Required Skills]: ${JSON.stringify(o.projectListing?.requiredSkills || [])}`);
    console.log(`[Budget]: ${o.projectListing?.budgetMin || 0} - ${o.projectListing?.budgetMax || 0} ${o.projectListing?.currency || "EUR"}`);
    console.log(`[Listing URL]: ${o.projectListing?.originalUrl || o.projectListing?.canonicalUrl}`);
    const desc = (o.projectListing?.fullDescription || o.summary || "").replace(/\s+/g, " ").trim();
    console.log(`[Description]: ${desc.slice(0, 300)}...`);
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());

