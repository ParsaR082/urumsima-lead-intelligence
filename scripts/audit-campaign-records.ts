import prisma from "../src/lib/db/prisma";

async function auditCampaignRecords() {
  console.log("=========================================================================");
  console.log("   URUMSIMA V2: AUDIT OF 35 GERMANY PILOT OPPORTUNITIES");
  console.log("=========================================================================\n");

  const germanyCampaign = await prisma.campaign.findFirst({
    where: { name: { contains: "GERMANY_PILOT" } },
  });

  if (!germanyCampaign) {
    console.error("Germany pilot campaign not found!");
    process.exit(1);
  }

  const oppLinks = await prisma.campaignOpportunity.findMany({
    where: { campaignId: germanyCampaign.id },
    include: {
      opportunity: {
        include: {
          businessLead: true,
          sources: { include: { sourceRegistry: true } },
          fieldProvenances: true,
          audits: true,
          analyses: true,
          contacts: true,
        },
      },
    },
    orderBy: { opportunity: { createdAt: "asc" } },
  });

  console.log(`Found ${oppLinks.length} opportunities linked to Germany Campaign.`);

  const records = oppLinks.map((l, index) => {
    const o = l.opportunity;
    const b = o.businessLead;
    const s = o.sources[0];
    const audit = o.audits[0];
    const ai = o.analyses[0];

    return {
      index: index + 1,
      opportunityId: o.id,
      title: o.title,
      city: o.city,
      countryCode: o.countryCode,
      address: o.address,
      latitude: o.latitude,
      longitude: o.longitude,
      industryKey: b?.industryKey,
      websiteUrl: b?.officialWebsiteUrl || null,
      websiteStatus: b?.websiteStatus,
      normalizedDomain: b?.normalizedDomain || null,
      phone: b?.phone || null,
      normalizedPhone: b?.normalizedPhone || null,
      email: b?.email || null,
      socials: {
        instagram: b?.instagramUrl || null,
        facebook: b?.facebookUrl || null,
        whatsapp: b?.whatsappPhone || null,
      },
      scoreOverall: o.scoreOverall,
      scoreConfidence: o.scoreConfidence,
      scoreExplanation: o.scoreExplanation,
      sourceRegistryId: s?.sourceRegistryId,
      externalId: s?.externalId,
      sourceUrl: s?.originalUrl,
      retrievedAt: s?.retrievedAt,
      rawPayload: s?.permittedRawPayload,
      hasAudit: !!audit,
      auditStatus: audit?.status,
      auditHttpStatus: (audit as any)?.httpStatus,
      auditTechnicalScore: (audit as any)?.technicalScore,
      hasAiAnalysis: !!ai,
      aiModel: ai?.model,
      aiOpportunityScore: (ai as any)?.opportunityScore,
      contactsCount: o.contacts.length,
    };
  });

  // Print all 35 records summary
  console.log("\n--- DETAILED SUMMARY OF ALL 35 RECORDS ---");
  for (const r of records) {
    console.log(
      `#${r.index} [${r.opportunityId}] ${r.title} | City: ${r.city} | Cat: ${r.industryKey} | Web: ${r.websiteUrl || "NONE"} (${r.websiteStatus}) | Phone: ${r.phone || "NONE"} | Email: ${r.email || "NONE"} | Score: ${r.scoreOverall}`
    );
  }

  // Audit website status breakdown
  const websiteStatusBreakdown: Record<string, number> = {};
  for (const r of records) {
    websiteStatusBreakdown[r.websiteStatus || "UNKNOWN"] =
      (websiteStatusBreakdown[r.websiteStatus || "UNKNOWN"] || 0) + 1;
  }
  console.log("\nWebsite Status Breakdown:", websiteStatusBreakdown);

  // Check suspicious records
  console.log("\n--- SUSPICIOUS / UNVERIFIED RECORDS AUDIT ---");
  for (const r of records) {
    const suspiciousReasons: string[] = [];
    // Generic names
    const genericNames = ["boutique", "bäckerei", "backerei", "hotel hamburg", "restaurant"];
    if (genericNames.some((g) => r.title.trim().toLowerCase() === g)) {
      suspiciousReasons.push(`Generic/Ambiguous name: "${r.title}"`);
    }

    // Phone country code check
    if (r.phone) {
      if (r.countryCode === "DE" && !r.phone.startsWith("+49") && !r.phone.startsWith("0")) {
        suspiciousReasons.push(`Phone country code mismatch: "${r.phone}" in Germany (country code DE)`);
      }
    }

    // Missing contact info
    const hasAnyContact = r.phone || r.email || r.socials.instagram || r.socials.facebook || r.socials.whatsapp;
    if (!hasAnyContact) {
      suspiciousReasons.push("Missing ALL contact channels (phone, email, social)");
    }

    // No website in OSM vs confirmed no website
    if (!r.websiteUrl) {
      suspiciousReasons.push("No website in OSM tags (unverified if website genuinely doesn't exist)");
    }

    if (suspiciousReasons.length > 0) {
      console.log(`Record #${r.index}: "${r.title}" (${r.city}) -> ${suspiciousReasons.join(" | ")}`);
    }
  }

  process.exit(0);
}

auditCampaignRecords().catch((err) => {
  console.error(err);
  process.exit(1);
});
