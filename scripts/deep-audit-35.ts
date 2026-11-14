import prisma from "../src/lib/db/prisma";

async function deepAuditAll35() {
  const germanyCampaign = await prisma.campaign.findFirst({
    where: { name: { contains: "GERMANY_PILOT" } },
  });

  const oppLinks = await prisma.campaignOpportunity.findMany({
    where: { campaignId: germanyCampaign!.id },
    include: {
      opportunity: {
        include: {
          businessLead: true,
          sources: true,
          contacts: true,
          audits: true,
          analyses: true,
        },
      },
    },
    orderBy: { opportunity: { createdAt: "asc" } },
  });

  const auditedRecords = oppLinks.map((link, idx) => {
    const opp = link.opportunity;
    const b = opp.businessLead!;
    const src = opp.sources[0];

    // Evaluate Quality State
    let qualityState: "VERIFIED" | "NEEDS_REVIEW" | "LOW_CONFIDENCE" | "REJECTED" = "VERIFIED";
    const issues: string[] = [];

    // Check geography
    const isGermany = opp.countryCode === "DE" || opp.countryName?.includes("Deutschland") || opp.countryName?.includes("Germany");
    const cityMatchesTarget = ["München", "Berlin", "Hamburg", "Munich"].includes(opp.city || "");

    if (!isGermany || !cityMatchesTarget) {
      qualityState = "REJECTED";
      issues.push(`Geographic mismatch: City "${opp.city}", Country "${opp.countryName || opp.countryCode}" is outside target pilot scope`);
    }

    // Check generic names
    const genericNames = ["boutique", "bäckerei", "backerei", "hotel hamburg", "restaurant", "hotel berlin", "restaurant hamburg", "restaurant berlin"];
    const isGeneric = genericNames.includes(opp.title.trim().toLowerCase());
    if (isGeneric) {
      if (qualityState !== "REJECTED") qualityState = "LOW_CONFIDENCE";
      issues.push(`Generic unbranded POI name: "${opp.title}"`);
    }

    // Check phone country code
    if (b.phone) {
      if (!b.phone.startsWith("+49") && !b.phone.startsWith("0") && !b.phone.startsWith("0049")) {
        if (qualityState !== "REJECTED") qualityState = "NEEDS_REVIEW";
        issues.push(`Phone country code does not match Germany (+49): "${b.phone}"`);
      }
    }

    // Check contactability
    const hasDirectContact = !!(b.phone || b.email || b.instagramUrl || b.facebookUrl || b.whatsappPhone);
    if (!hasDirectContact) {
      if (qualityState === "VERIFIED") qualityState = "NEEDS_REVIEW";
      issues.push("No direct contact channels (phone, email, social) available in source record");
    }

    // Website status review
    let websiteEvidence = "OSM official tag exists";
    let websiteVerificationStatus = b.websiteStatus;
    if (!b.officialWebsiteUrl) {
      websiteEvidence = "No 'website' or 'contact:website' tag in OSM Node";
      // In OSM, an absent tag does not prove absence in the real world
      websiteVerificationStatus = "WEBSITE_NOT_FOUND_IN_PROVIDER_DATA" as any;
    } else {
      websiteEvidence = `Tag: ${b.officialWebsiteUrl}`;
    }

    // Enterprise / Large Chain check
    const isEnterpriseChain = [
      "Kempinski",
      "ACHAT",
      "elaya",
      "Mercure",
      "H2 Hotel",
      "Leonardo Hotel",
      "Accor",
    ].some((brand) => opp.title.includes(brand));

    if (isEnterpriseChain) {
      issues.push("Enterprise hotel chain branch: Web procurement is corporate-controlled, low SMB fit");
    }

    return {
      index: idx + 1,
      id: opp.id,
      title: opp.title,
      city: opp.city,
      country: opp.countryName || opp.countryCode,
      category: b.industryKey || "unknown",
      websiteUrl: b.officialWebsiteUrl,
      websiteStatus: b.websiteStatus,
      websiteEvidence,
      phone: b.phone,
      email: b.email,
      social: b.instagramUrl || b.facebookUrl || b.whatsappPhone || null,
      score: opp.scoreOverall,
      qualityState,
      isEnterpriseChain,
      issues,
      sourceId: src?.sourceRegistryId,
      externalId: src?.externalId,
    };
  });

  console.log(JSON.stringify(auditedRecords, null, 2));
}

deepAuditAll35().catch(console.error);

