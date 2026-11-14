import prisma from "../src/lib/db/prisma";

async function generateAuditData() {
  const germanyCampaign = await prisma.campaign.findFirst({
    where: { name: { contains: "GERMANY_PILOT" } },
  });

  const links = await prisma.campaignOpportunity.findMany({
    where: { campaignId: germanyCampaign!.id },
    include: {
      opportunity: {
        include: {
          businessLead: true,
          sources: true,
          audits: true,
          analyses: true,
        },
      },
    },
    orderBy: { opportunity: { createdAt: "asc" } },
  });

  console.log("Generating full data tables for GERMANY_DATA_QUALITY_AUDIT.md...\n");

  const records = links.map((link, idx) => {
    const o = link.opportunity;
    const b = o.businessLead!;
    const s = o.sources[0];
    const audit = o.audits[0];
    const ai = o.analyses[0];

    // Determine quality state
    let qualityState: "VERIFIED" | "NEEDS_REVIEW" | "LOW_CONFIDENCE" | "REJECTED" = "VERIFIED";
    const issues: string[] = [];

    const isGermany = o.countryCode === "DE" || o.countryName?.includes("Deutschland") || o.countryName?.includes("Germany");
    const isTargetCity = ["München", "Berlin", "Hamburg", "Munich"].includes(o.city || "");
    const genericNames = ["boutique", "bäckerei", "backerei", "hotel hamburg", "restaurant", "hotel berlin", "restaurant hamburg", "restaurant berlin"];
    const isGeneric = genericNames.includes(o.title.trim().toLowerCase());
    const isEnterpriseChain = ["kempinski", "achat", "elaya", "mercure", "h2 hotel", "leonardo hotel", "accor"].some((c) => o.title.toLowerCase().includes(c));

    if (!isGermany || !isTargetCity) {
      qualityState = "REJECTED";
      issues.push(`Location mismatch (${o.city}, ${o.countryName || o.countryCode})`);
    } else if (isGeneric) {
      qualityState = "LOW_CONFIDENCE";
      issues.push("Generic unbranded name");
    } else if (!b.phone && !b.email && !b.instagramUrl) {
      qualityState = "NEEDS_REVIEW";
      issues.push("Missing direct contact");
    }

    if (b.phone && !b.phone.startsWith("+49") && !b.phone.startsWith("0")) {
      if (qualityState !== "REJECTED") qualityState = "NEEDS_REVIEW";
      issues.push(`Foreign phone prefix (${b.phone})`);
    }

    if (isEnterpriseChain) {
      issues.push("Enterprise hotel chain branch");
    }

    // Proposed calibrated score
    let proposedScore = o.scoreOverall || 50;
    if (qualityState === "REJECTED") {
      proposedScore = Math.min(30, proposedScore);
    } else if (qualityState === "LOW_CONFIDENCE") {
      proposedScore = Math.min(35, proposedScore);
    } else if (isEnterpriseChain) {
      proposedScore = Math.max(45, proposedScore - 20); // Enterprise procurement penalty
    } else if (b.websiteStatus === "NO_WEBSITE_FOUND_IN_PROVIDER_DATA" && (b.phone || b.email || b.instagramUrl)) {
      // Unverified absence: provisional score 74 instead of 85
      proposedScore = 74;
    }

    return {
      index: idx + 1,
      id: o.id,
      title: o.title,
      city: o.city,
      country: o.countryName || o.countryCode,
      category: b.industryKey,
      websiteUrl: b.officialWebsiteUrl,
      websiteStatus: b.websiteStatus,
      phone: b.phone,
      email: b.email,
      social: b.instagramUrl ? "Instagram" : b.facebookUrl ? "Facebook" : b.whatsappPhone ? "WhatsApp" : null,
      currentScore: o.scoreOverall,
      proposedScore,
      qualityState,
      isEnterpriseChain,
      issues: issues.join("; ") || "None",
      sourceRegistryId: s?.sourceRegistryId,
      externalId: s?.externalId,
      retrievedAt: s?.retrievedAt.toISOString(),
      auditStatus: audit ? `HTTP ${(audit as any)?.httpStatus} (${audit.status})` : "Not Audited",
      aiStatus: ai ? `${ai.model} (${(ai as any)?.opportunityScore}/100)` : "Not Analyzed",
    };
  });

  return records;
}

generateAuditData().then((data) => {
  console.log(`Total audited records: ${data.length}`);
  // Let's output markdown table of all 35 records
  console.log("| # | Business Name | City, Country | Category | Website (Status) | Phone | Quality State | Current Score | Calibrated Score | Issues / Rationale |");
  console.log("|---|---|---|---|---|---|:---:|:---:|:---:|---|");
  for (const r of data) {
    const webStr = r.websiteUrl ? `[Link](${r.websiteUrl}) (\`${r.websiteStatus}\`)` : `None (\`${r.websiteStatus}\`)`;
    console.log(`| ${r.index} | **${r.title}** | ${r.city}, ${r.country} | ${r.category} | ${webStr} | ${r.phone || "—"} | \`${r.qualityState}\` | **${r.currentScore}** | **${r.proposedScore}** | ${r.issues} |`);
  }
  process.exit(0);
}).catch(console.error);
