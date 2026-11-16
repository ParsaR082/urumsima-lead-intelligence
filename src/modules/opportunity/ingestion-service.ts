import prisma from "@/lib/db/prisma";
import { NormalizedBusinessResult, NormalizedProjectResult } from "../sources/types";
import { calculateBusinessOpportunityScore, calculateProjectFitScore } from "../scoring/opportunity-scoring";
import { normalizeDomain, normalizeBusinessName, normalizePhone } from "../discovery/normalization";
import { determineQualityState, evaluateChannelEligibility } from "../compliance/german-outreach-rules";
import { isCountryExcluded } from "@/lib/constants/geo-blacklist";
import logger from "@/lib/logger";

export interface IngestionResult {
  opportunityId: string;
  isNew: boolean;
  isDuplicate: boolean;
  matchedBy?: "source_id" | "domain" | "listing_id" | "phone";
}

/**
 * Ingest a discovered business lead idempotently
 */
export async function ingestBusinessLead(
  item: NormalizedBusinessResult,
  campaignId?: string,
  providerRunId?: string
): Promise<IngestionResult> {
  // Reject leads from explicitly blacklisted countries
  if (isCountryExcluded(item.countryCode)) {
    logger.info(`[BusinessIngest] Skipping lead from excluded country: ${item.countryCode}`);
    return {
      opportunityId: "",
      isNew: false,
      isDuplicate: false,
    };
  }

  const normName = normalizeBusinessName(item.name);
  const normDomain = normalizeDomain(item.websiteUrl);
  const normPhone = normalizePhone(item.phone, item.countryCode);

  // 1. Check by SourceRecord
  const existingSource = await prisma.sourceRecord.findUnique({
    where: {
      sourceRegistryId_externalId: {
        sourceRegistryId: item.sourceId,
        externalId: item.externalId,
      },
    },
    include: { opportunity: { include: { businessLead: true } } },
  });

  if (existingSource && existingSource.opportunity) {
    const opp = existingSource.opportunity;
    // Update last seen
    await prisma.opportunity.update({
      where: { id: opp.id },
      data: { lastSeenAt: new Date() },
    });

    if (campaignId) {
      await prisma.campaignOpportunity.upsert({
        where: { campaignId_opportunityId: { campaignId, opportunityId: opp.id } },
        create: { campaignId, opportunityId: opp.id },
        update: {},
      });
    }

    // Enrich missing fields if present in new discovery
    if (opp.businessLead) {
      const updates: any = {};
      if (!opp.businessLead.officialWebsiteUrl && item.websiteUrl) {
        updates.officialWebsiteUrl = item.websiteUrl;
        updates.normalizedDomain = normDomain;
        updates.websiteStatus = "WEBSITE_CONFIRMED_EXISTS";
      }
      if (!opp.businessLead.phone && item.phone) updates.phone = item.phone;
      if (!opp.businessLead.email && item.email) updates.email = item.email;
      if (!opp.businessLead.instagramUrl && item.instagramUrl) updates.instagramUrl = item.instagramUrl;
      if (!opp.businessLead.facebookUrl && item.facebookUrl) updates.facebookUrl = item.facebookUrl;
      if (!opp.businessLead.whatsappPhone && item.whatsappPhone) updates.whatsappPhone = item.whatsappPhone;

      if (Object.keys(updates).length > 0) {
        await prisma.businessLeadDetails.update({
          where: { id: opp.businessLead.id },
          data: updates,
        });
      }
    }

    return {
      opportunityId: opp.id,
      isNew: false,
      isDuplicate: true,
      matchedBy: "source_id",
    };
  }

  // 2. Check by Normalized Domain if website exists
  if (normDomain) {
    const existingByDomain = await prisma.businessLeadDetails.findFirst({
      where: { normalizedDomain: normDomain },
      include: { opportunity: true },
    });

    if (existingByDomain && existingByDomain.opportunity) {
      const opp = existingByDomain.opportunity;
      await prisma.opportunity.update({
        where: { id: opp.id },
        data: { lastSeenAt: new Date() },
      });

      // Record new SourceRecord under existing opportunity
      await prisma.sourceRecord.create({
        data: {
          opportunityId: opp.id,
          sourceRegistryId: item.sourceId,
          externalId: item.externalId,
          providerRunId,
          retrievalMethod: "API",
          fieldProvenance: item.provenance || {},
        },
      }).catch(() => {});

      if (campaignId) {
        await prisma.campaignOpportunity.upsert({
          where: { campaignId_opportunityId: { campaignId, opportunityId: opp.id } },
          create: { campaignId, opportunityId: opp.id },
          update: {},
        });
      }

      return {
        opportunityId: opp.id,
        isNew: false,
        isDuplicate: true,
        matchedBy: "domain",
      };
    }
  }

  // 3. Create Brand New Opportunity
  const scoreResult = calculateBusinessOpportunityScore({
    hasWebsite: !!item.websiteUrl,
    hasPhone: !!item.phone,
    hasEmail: !!item.email,
    hasAddress: !!item.address,
    hasSocialChannels: !!(item.instagramUrl || item.facebookUrl || item.whatsappPhone),
    industryKey: item.category,
  });

  const websiteStatus = item.websiteUrl
    ? "WEBSITE_CONFIRMED_EXISTS"
    : "NO_WEBSITE_FOUND_IN_PROVIDER_DATA";

  // Evaluate Compliance and Quality Profile
  const compliance = evaluateChannelEligibility({
    countryCode: item.countryCode,
    countryName: item.countryName,
    city: item.city,
    title: item.name,
    address: item.address,
    latitude: item.latitude,
    longitude: item.longitude,
    postalCode: item.address ? item.address.match(/\b\d{5}\b/)?.[0] || null : null,
    businessLead: {
      phone: item.phone,
      email: item.email,
      instagramUrl: item.instagramUrl,
      officialWebsiteUrl: item.websiteUrl,
    },
  });

  let initialStatus: any = "NEW";
  let initialPriority: any = "MEDIUM";
  let finalScore = scoreResult.opportunityScore;
  let finalConfidence = scoreResult.confidenceScore;

  if (compliance.qualityState === "REJECTED") {
    initialStatus = "ARCHIVED";
    initialPriority = "LOW";
    finalScore = Math.min(30, finalScore);
  } else if (compliance.qualityState === "LOW_CONFIDENCE") {
    initialStatus = "NEW";
    initialPriority = "LOW";
    finalScore = Math.min(35, finalScore);
    finalConfidence = Math.min(0.4, finalConfidence);
  } else if (compliance.qualityState === "NEEDS_REVIEW") {
    initialStatus = "NEEDS_REVIEW";
    initialPriority = "MEDIUM";
  } else if (compliance.qualityState === "VERIFIED") {
    initialStatus = finalScore >= 75 ? "HIGH_PRIORITY" : "NEW";
    initialPriority = finalScore >= 75 ? "HIGH" : "MEDIUM";
  }

  const tags = [
    `QUALITY:${compliance.qualityState}`,
    `ELIGIBILITY:EMAIL:${compliance.decisions.email.state}`,
    `ELIGIBILITY:PHONE:${compliance.decisions.telephone.state}`,
    `ELIGIBILITY:POSTAL:${compliance.decisions.postal.state}`,
  ];
  if (compliance.qualityState === "REJECTED") {
    tags.push("EXCLUDE_FROM_GERMAN_SALES");
  }

  const newOpp = await prisma.opportunity.create({
    data: {
      type: "BUSINESS_LEAD",
      title: item.name,
      summary: `${item.name} (${item.category || "کسب‌وکار"}) در ${item.city || "نامشخص"}، ${item.countryName || item.countryCode || ""}`,
      status: initialStatus,
      priority: initialPriority,
      countryCode: item.countryCode,
      countryName: item.countryName,
      city: item.city,
      address: item.address,
      latitude: item.latitude,
      longitude: item.longitude,
      scoreOverall: finalScore,
      scoreConfidence: finalConfidence,
      scoreExplanation: `${scoreResult.explanation} • [انطباق آلمان: ${compliance.overallSummary}]`,
      tags,
      businessLead: {
        create: {
          legalName: item.name,
          tradingName: item.name,
          normalizedName: normName,
          industryKey: item.category,
          categoryLabels: item.category ? [item.category] : [],
          officialWebsiteUrl: item.websiteUrl,
          normalizedDomain: normDomain,
          websiteStatus,
          phone: item.phone,
          normalizedPhone: normPhone,
          email: item.email,
          instagramUrl: item.instagramUrl,
          facebookUrl: item.facebookUrl,
          whatsappPhone: item.whatsappPhone,
          linkedinUrl: item.linkedinUrl,
          websiteQualityScore: scoreResult.websiteQualityScore,
          businessPotentialScore: scoreResult.businessPotentialScore,
          serviceFitScore: scoreResult.serviceFitScore,
          opportunityScore: scoreResult.opportunityScore,
          confidenceScore: scoreResult.confidenceScore,
        },
      },
      sources: {
        create: {
          sourceRegistryId: item.sourceId,
          externalId: item.externalId,
          providerRunId,
          retrievalMethod: "API",
          fieldProvenance: item.provenance || {},
          permittedRawPayload: item.rawMetadata || {},
        },
      },
    },
  });

  // Create FieldProvenances
  for (const [field, srcName] of Object.entries(item.provenance || {})) {
    await prisma.fieldProvenance.create({
      data: {
        opportunityId: newOpp.id,
        fieldName: field,
        sourceRegistryId: item.sourceId,
        observedValue: (item as any)[field] ? String((item as any)[field]) : null,
      },
    }).catch(() => {});
  }

  // Create Contacts
  if (item.phone) {
    await prisma.contact.create({
      data: {
        opportunityId: newOpp.id,
        type: "PHONE",
        value: item.phone,
        sourceProvider: item.sourceId,
      },
    }).catch(() => {});
  }
  if (item.email) {
    await prisma.contact.create({
      data: {
        opportunityId: newOpp.id,
        type: "EMAIL",
        value: item.email,
        sourceProvider: item.sourceId,
      },
    }).catch(() => {});
  }
  if (item.instagramUrl) {
    await prisma.contact.create({
      data: {
        opportunityId: newOpp.id,
        type: "INSTAGRAM",
        value: item.instagramUrl,
        sourceProvider: item.sourceId,
      },
    }).catch(() => {});
  }
  if (item.whatsappPhone) {
    await prisma.contact.create({
      data: {
        opportunityId: newOpp.id,
        type: "WHATSAPP",
        value: item.whatsappPhone,
        sourceProvider: item.sourceId,
      },
    }).catch(() => {});
  }
  const tgValue = item.rawMetadata?.telegram || item.provenance?.telegram;
  if (tgValue) {
    await prisma.contact.create({
      data: {
        opportunityId: newOpp.id,
        type: "TELEGRAM",
        value: String(tgValue),
        sourceProvider: item.sourceId,
      },
    }).catch(() => {});
  }
  const vkValue = item.rawMetadata?.vk || item.provenance?.vk;
  if (vkValue) {
    await prisma.contact.create({
      data: {
        opportunityId: newOpp.id,
        type: "VK",
        value: String(vkValue),
        sourceProvider: item.sourceId,
      },
    }).catch(() => {});
  }
  if (item.linkedinUrl) {
    await prisma.contact.create({
      data: {
        opportunityId: newOpp.id,
        type: "LINKEDIN",
        value: item.linkedinUrl,
        sourceProvider: item.sourceId,
      },
    }).catch(() => {});
  }

  // Link to Campaign if provided
  if (campaignId) {
    await prisma.campaignOpportunity.create({
      data: {
        campaignId,
        opportunityId: newOpp.id,
      },
    }).catch(() => {});
  }

  // Dual-write legacy Lead model for backward compatibility
  try {
    await prisma.lead.create({
      data: {
        name: item.name,
        normalizedName: normName,
        countryCode: item.countryCode || "GLOBAL",
        countryName: item.countryName || item.countryCode || "Worldwide",
        city: item.city || "All",
        address: item.address,
        websiteUrl: item.websiteUrl,
        normalizedDomain: normDomain,
        phone: item.phone,
        email: item.email,
        instagramUrl: item.instagramUrl,
        facebookUrl: item.facebookUrl,
        whatsappPhone: item.whatsappPhone,
        opportunityScore: scoreResult.opportunityScore,
        websiteQualityScore: scoreResult.websiteQualityScore,
        businessPotentialScore: scoreResult.businessPotentialScore,
        serviceFitScore: scoreResult.serviceFitScore,
        scoreExplanation: scoreResult.explanation,
        leadStatus: scoreResult.opportunityScore >= 75 ? "HIGH_PRIORITY" : "NEW",
        websiteStatus: item.websiteUrl ? "REACHABLE" : "NO_WEBSITE_FOUND",
      },
    });
  } catch (err: any) {
    // Ignore legacy mirror errors
  }

  logger.info(`[Ingest] Ingested new business opportunity: ${newOpp.title} (${newOpp.id})`);
  return {
    opportunityId: newOpp.id,
    isNew: true,
    isDuplicate: false,
  };
}

/**
 * Ingest a discovered project listing idempotently
 */
export async function ingestProjectListing(
  item: NormalizedProjectResult,
  campaignId?: string,
  providerRunId?: string
): Promise<IngestionResult> {
  // 1. Check exact match by SourceRecord
  const existingSource = await prisma.sourceRecord.findUnique({
    where: {
      sourceRegistryId_externalId: {
        sourceRegistryId: item.sourceId,
        externalId: item.externalListingId,
      },
    },
    include: { opportunity: true },
  });

  if (existingSource && existingSource.opportunity) {
    const opp = existingSource.opportunity;
    await prisma.opportunity.update({
      where: { id: opp.id },
      data: { lastSeenAt: new Date() },
    });

    if (campaignId) {
      await prisma.campaignOpportunity.upsert({
        where: { campaignId_opportunityId: { campaignId, opportunityId: opp.id } },
        create: { campaignId, opportunityId: opp.id },
        update: {},
      });
    }

    return {
      opportunityId: opp.id,
      isNew: false,
      isDuplicate: true,
      matchedBy: "listing_id",
    };
  }

  // 2. Check by canonical URL
  if (item.canonicalUrl) {
    const existingByUrl = await prisma.projectListingDetails.findFirst({
      where: { canonicalUrl: item.canonicalUrl },
      include: { opportunity: true },
    });

    if (existingByUrl && existingByUrl.opportunity) {
      const opp = existingByUrl.opportunity;
      await prisma.opportunity.update({
        where: { id: opp.id },
        data: { lastSeenAt: new Date() },
      });

      if (campaignId) {
        await prisma.campaignOpportunity.upsert({
          where: { campaignId_opportunityId: { campaignId, opportunityId: opp.id } },
          create: { campaignId, opportunityId: opp.id },
          update: {},
        });
      }

      return {
        opportunityId: opp.id,
        isNew: false,
        isDuplicate: true,
        matchedBy: "listing_id",
      };
    }
  }

  // 3. Create Brand New Project Opportunity
  const scoreResult = calculateProjectFitScore({
    title: item.title,
    description: item.fullDescription || "",
    budgetMin: item.budgetMin,
    budgetMax: item.budgetMax,
    currency: item.currency,
    budgetType: item.budgetType,
    clientVerified: item.clientVerified,
    requiredSkills: item.requiredSkills,
    postedDate: item.postedDate,
    deadline: item.deadline,
  });

  const oppType = item.isEmploymentSignal
    ? "EMPLOYMENT_SIGNAL"
    : item.sourceId === "PRJ-F02"
    ? "PROCUREMENT_NOTICE"
    : "PROJECT_LISTING";

  const newOpp = await prisma.opportunity.create({
    data: {
      type: oppType as any,
      title: item.title,
      summary: (item.fullDescription || "").slice(0, 300),
      status: scoreResult.overallScore >= 80 ? "HIGH_PRIORITY" : "QUALIFIED",
      priority: scoreResult.overallScore >= 80 ? "HIGH" : "MEDIUM",
      scoreOverall: scoreResult.overallScore,
      scoreConfidence: scoreResult.confidenceScore,
      scoreExplanation: scoreResult.explanation,
      firstSeenAt: item.postedDate || new Date(),
      lastSeenAt: new Date(),
      projectListing: {
        create: {
          sourcePlatform: item.sourceId,
          externalListingId: item.externalListingId,
          canonicalUrl: item.canonicalUrl,
          originalUrl: item.originalUrl,
          fullDescription: item.fullDescription,
          category: item.category,
          projectType: item.projectType,
          budgetType: item.budgetType as any,
          budgetMin: item.budgetMin,
          budgetMax: item.budgetMax,
          currency: item.currency || "EUR",
          clientDisplayName: item.clientDisplayName,
          clientLocation: item.clientLocation,
          clientVerified: item.clientVerified ?? false,
          postedDate: item.postedDate,
          deadline: item.deadline,
          listingStatus: item.listingStatus as any,
          requiredSkills: item.requiredSkills || [],
          isEmploymentSignal: item.isEmploymentSignal ?? false,
          skillsFitScore: scoreResult.skillsFitScore,
          budgetFitScore: scoreResult.budgetFitScore,
          clientCredibilityScore: scoreResult.clientCredibilityScore,
          feasibilityScore: scoreResult.feasibilityScore,
          commercialAttractivenessScore: scoreResult.commercialAttractivenessScore,
          freshnessScore: scoreResult.freshnessScore,
        },
      },
      sources: {
        create: {
          sourceRegistryId: item.sourceId,
          externalId: item.externalListingId,
          originalUrl: item.canonicalUrl,
          providerRunId,
          retrievalMethod: "API",
          fieldProvenance: item.provenance || {},
          permittedRawPayload: item.rawMetadata || {},
        },
      },
    },
  });

  if (campaignId) {
    await prisma.campaignOpportunity.create({
      data: {
        campaignId,
        opportunityId: newOpp.id,
      },
    }).catch(() => {});
  }

  logger.info(`[Ingest] Ingested new project listing opportunity: ${newOpp.title} (${newOpp.id})`);
  return {
    opportunityId: newOpp.id,
    isNew: true,
    isDuplicate: false,
  };
}

