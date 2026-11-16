import prisma from "@/lib/db/prisma";

async function main() {
  const opps = await prisma.opportunity.findMany({
    where: {
      status: { in: ["HIGH_PRIORITY", "QUALIFIED"] },
      type: "PROJECT_LISTING",
    },
    include: { projectListing: true, contacts: true },
    orderBy: [{ hasDirectContact: "desc" }, { scoreOverall: "desc" }],
  });

  console.log("Total Qualified Projects in DB:", opps.length);
  for (const o of opps) {
    const contactInfo = o.hasDirectContact
      ? `[DIRECT CONTACT: ${o.primaryContactMethod} -> ${o.primaryContactValue}]`
      : "[NO DIRECT CONTACT (Platform Intermediary)]";
    console.log(`- [${o.projectListing?.sourcePlatform}] [Score: ${o.scoreOverall}] [Priority: ${o.priority}] ${o.title}\n  ${contactInfo} (URL: ${o.primaryContactUrl || o.projectListing?.canonicalUrl})`);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());

