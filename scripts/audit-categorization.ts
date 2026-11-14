import prisma from "../src/lib/db/prisma";

async function main() {
  const germanyCampaign = await prisma.campaign.findFirst({ where: { name: { contains: "GERMANY_PILOT" } } });
  const links = await prisma.campaignOpportunity.findMany({
    where: { campaignId: germanyCampaign!.id },
    include: { opportunity: { include: { businessLead: true, sources: true } } },
    orderBy: { opportunity: { createdAt: "asc" } },
  });

  const groups: Record<string, any[]> = { REJECTED: [], LOW_CONFIDENCE: [], NEEDS_REVIEW: [], VERIFIED: [] };

  for (const l of links) {
    const o = l.opportunity;
    const b = o.businessLead!;
    const isGermany = o.countryCode === "DE" || o.countryName?.includes("Deutschland") || o.countryName?.includes("Germany");
    const isTargetCity = ["München", "Berlin", "Hamburg", "Munich"].includes(o.city || "");
    const isGeneric = ["boutique", "bäckerei", "backerei", "hotel hamburg", "restaurant", "hotel berlin", "restaurant hamburg", "restaurant berlin"].includes(o.title.trim().toLowerCase());
    const hasContact = !!(b.phone || b.email || b.instagramUrl || b.facebookUrl || b.whatsappPhone);

    const item = {
      id: o.id,
      title: o.title,
      city: o.city,
      country: o.countryName || o.countryCode,
      category: b.industryKey,
      website: b.officialWebsiteUrl,
      websiteStatus: b.websiteStatus,
      phone: b.phone,
      email: b.email,
      social: b.instagramUrl || b.facebookUrl || b.whatsappPhone || null,
      score: o.scoreOverall,
    };

    if (!isGermany || !isTargetCity) {
      groups.REJECTED.push(item);
    } else if (isGeneric) {
      groups.LOW_CONFIDENCE.push(item);
    } else if (!hasContact) {
      groups.NEEDS_REVIEW.push(item);
    } else {
      groups.VERIFIED.push(item);
    }
  }

  console.log(`REJECTED (${groups.REJECTED.length}):`);
  groups.REJECTED.forEach((r, i) => console.log(`  ${i + 1}. [${r.id}] ${r.title} (${r.city}, ${r.country}) | Phone: ${r.phone || "NONE"} | Web: ${r.website || "NONE"}`));

  console.log(`\nLOW_CONFIDENCE (${groups.LOW_CONFIDENCE.length}):`);
  groups.LOW_CONFIDENCE.forEach((r, i) => console.log(`  ${i + 1}. [${r.id}] ${r.title} (${r.city}) | Phone: ${r.phone || "NONE"} | Web: ${r.website || "NONE"}`));

  console.log(`\nNEEDS_REVIEW (${groups.NEEDS_REVIEW.length}):`);
  groups.NEEDS_REVIEW.forEach((r, i) => console.log(`  ${i + 1}. [${r.id}] ${r.title} (${r.city}) | Phone: ${r.phone || "NONE"} | Web: ${r.website || "NONE"}`));

  console.log(`\nVERIFIED (${groups.VERIFIED.length}):`);
  groups.VERIFIED.forEach((r, i) => console.log(`  ${i + 1}. [${r.id}] ${r.title} (${r.city}) | Phone: ${r.phone || "NONE"} | Web: ${r.website || "NONE"} | Score: ${r.score}`));
}

main().then(() => process.exit(0)).catch(console.error);

