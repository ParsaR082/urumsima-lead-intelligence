import prisma from "../src/lib/db/prisma";

async function main() {
  const germanyCampaign = await prisma.campaign.findFirst({
    where: { name: { contains: "GERMANY_PILOT" } },
  });

  const links = await prisma.campaignOpportunity.findMany({
    where: { campaignId: germanyCampaign!.id },
    include: {
      opportunity: {
        include: { businessLead: true },
      },
    },
    orderBy: { opportunity: { createdAt: "asc" } },
  });

  console.log("| # | Opportunity ID | Business Title | City | Quality State | Email Eligibility | Telephone Eligibility | Postal Eligibility | Status | Priority | Score |");
  console.log("|---|---|---|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|");

  links.forEach((l, idx) => {
    const o = l.opportunity;
    const tags = Array.isArray(o.tags) ? (o.tags as string[]) : [];
    const quality = tags.find((t) => t.startsWith("QUALITY:"))?.split(":")[1] || "UNKNOWN";
    const emailElig = tags.find((t) => t.startsWith("ELIGIBILITY:EMAIL:"))?.split(":")[2] || "UNKNOWN";
    const phoneElig = tags.find((t) => t.startsWith("ELIGIBILITY:PHONE:"))?.split(":")[2] || "UNKNOWN";
    const postalElig = tags.find((t) => t.startsWith("ELIGIBILITY:POSTAL:"))?.split(":")[2] || "UNKNOWN";

    console.log(
      `| ${idx + 1} | \`${o.id}\` | **${o.title}** | ${o.city || "—"} | \`${quality}\` | \`${emailElig}\` | \`${phoneElig}\` | \`${postalElig}\` | \`${o.status}\` | \`${o.priority}\` | **${o.scoreOverall}/100** |`
    );
  });
}

main().then(() => process.exit(0)).catch(console.error);

