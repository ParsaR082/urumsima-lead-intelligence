import prisma from "@/lib/db/prisma";
import { ProviderBusinessResult } from "@/modules/discovery/types";
import {
  normalizeDomain,
  normalizeUrl,
  normalizePhone,
  normalizeBusinessName,
  normalizeCountryCode,
} from "@/modules/discovery/normalization";
import { calculateOpportunityScore } from "@/modules/ai-scoring/scoring";
import logger from "@/lib/logger";

export interface SaveLeadResult {
  leadId: string;
  isNew: boolean;
  isDuplicate: boolean;
  matchedBy?: "domain" | "provider_id" | "phone";
}

export async function processAndSaveDiscoveredLead(
  item: ProviderBusinessResult,
  campaignId?: string
): Promise<SaveLeadResult> {
  const normDomain = normalizeDomain(item.websiteUrl);
  const normUrl = normalizeUrl(item.websiteUrl);
  const normPhone = normalizePhone(item.phone, item.countryCode);
  const normName = normalizeBusinessName(item.name);
  const countryCode = normalizeCountryCode(item.countryCode);

  // 1. Check existing by provider + externalId
  const existingSource = await prisma.leadSource.findFirst({
    where: {
      provider: { key: item.providerId },
      externalId: item.externalId,
    },
    include: { lead: true },
  });

  if (existingSource) {
    // Already saved from this exact provider record
    if (campaignId) {
      await prisma.campaignLead.upsert({
        where: {
          campaignId_leadId: { campaignId, leadId: existingSource.leadId },
        },
        create: { campaignId, leadId: existingSource.leadId },
        update: {},
      });
    }
    return {
      leadId: existingSource.leadId,
      isNew: false,
      isDuplicate: true,
      matchedBy: "provider_id",
    };
  }

  // 2. Check existing by normalized domain (if domain is valid)
  let existingLead: any = null;
  if (normDomain) {
    existingLead = await prisma.lead.findFirst({
      where: { normalizedDomain: normDomain },
    });
  }

  // 3. Check existing by normalized phone (if phone is valid)
  if (!existingLead && normPhone) {
    existingLead = await prisma.lead.findFirst({
      where: {
        phone: normPhone,
        countryCode: countryCode,
      },
    });
  }

  // Find or link Industry
  let industryId: string | null = null;
  if (item.category) {
    const matchedIndustry = await prisma.industry.findFirst({
      where: {
        OR: [
          { key: item.category },
          { name: { contains: item.category, mode: "insensitive" } },
        ],
      },
    });
    if (matchedIndustry) industryId = matchedIndustry.id;
  }

  // Find provider database record
  let providerRecord = await prisma.discoveryProvider.findUnique({
    where: { key: item.providerId },
  });
  if (!providerRecord) {
    providerRecord = await prisma.discoveryProvider.create({
      data: {
        key: item.providerId,
        displayName: item.providerId.toUpperCase(),
        enabled: true,
      },
    });
  }

  if (existingLead) {
    // Conservative merge: add LeadSource and update missing fields only
    await prisma.leadSource.create({
      data: {
        leadId: existingLead.id,
        providerId: providerRecord.id,
        externalId: item.externalId,
        sourceUrl: item.sourceUrl,
        fieldProvenance: item.fieldProvenance,
        permittedMetadata: item.rawMetadata,
      },
    });

    // Update missing fields on existing lead
    const updates: any = {};
    if (!existingLead.websiteUrl && normUrl) {
      updates.websiteUrl = normUrl;
      updates.normalizedDomain = normDomain;
      updates.websiteStatus = "NOT_RESEARCHED";
    }
    if (!existingLead.phone && normPhone) {
      updates.phone = normPhone;
    }
    if (!existingLead.email && item.email) {
      updates.email = item.email.trim().toLowerCase();
    }
    if (!existingLead.instagramUrl && item.instagramUrl) {
      updates.instagramUrl = item.instagramUrl;
    }
    if (!existingLead.facebookUrl && item.facebookUrl) {
      updates.facebookUrl = item.facebookUrl;
    }
    if (!existingLead.whatsappPhone && item.whatsappPhone) {
      updates.whatsappPhone = item.whatsappPhone;
    }
    if (!existingLead.address && item.address) {
      updates.address = item.address;
    }

    if (Object.keys(updates).length > 0) {
      await prisma.lead.update({
        where: { id: existingLead.id },
        data: updates,
      });
    }

    if (campaignId) {
      await prisma.campaignLead.upsert({
        where: {
          campaignId_leadId: { campaignId, leadId: existingLead.id },
        },
        create: { campaignId, leadId: existingLead.id },
        update: {},
      });
    }

    return {
      leadId: existingLead.id,
      isNew: false,
      isDuplicate: true,
      matchedBy: normDomain ? "domain" : "phone",
    };
  }

  // Compute initial deterministic scores
  const scoreResult = calculateOpportunityScore({
    hasWebsite: !!normUrl,
    hasPhone: !!normPhone,
    hasEmail: !!item.email,
    hasAddress: !!item.address,
    rating: item.rating,
    reviewCount: item.reviewCount,
    category: item.category,
  });

  // Create brand new Lead
  const newLead = await prisma.lead.create({
    data: {
      name: item.name.trim(),
      normalizedName: normName,
      countryCode,
      countryName: item.countryName || item.countryCode,
      city: item.city.trim(),
      address: item.address,
      normalizedAddress: item.address ? item.address.toLowerCase().trim() : null,
      websiteUrl: normUrl,
      normalizedDomain: normDomain,
      phone: normPhone,
      email: item.email ? item.email.trim().toLowerCase() : null,
      instagramUrl: item.instagramUrl || null,
      facebookUrl: item.facebookUrl || null,
      whatsappPhone: item.whatsappPhone || null,
      latitude: item.latitude,
      longitude: item.longitude,
      industryId,
      websiteStatus: normUrl ? "NOT_RESEARCHED" : "NO_WEBSITE_FOUND",
      leadStatus: "NEW",
      businessPotentialScore: scoreResult.businessPotentialScore,
      websiteQualityScore: scoreResult.websiteQualityScore,
      serviceFitScore: scoreResult.serviceFitScore,
      opportunityScore: scoreResult.opportunityScore,
      scoreExplanation: scoreResult.explanation,
      lastDiscoveredAt: new Date(),
    },
  });

  // Create LeadSource
  await prisma.leadSource.create({
    data: {
      leadId: newLead.id,
      providerId: providerRecord.id,
      externalId: item.externalId,
      sourceUrl: item.sourceUrl,
      fieldProvenance: item.fieldProvenance,
      permittedMetadata: item.rawMetadata,
    },
  });

  // Create Website entry if URL exists
  if (normUrl && normDomain) {
    await prisma.website.create({
      data: {
        leadId: newLead.id,
        url: normUrl,
        normalizedDomain: normDomain,
        status: "UNCHECKED",
      },
    });
  }

  // Create Contacts
  if (normPhone) {
    await prisma.contact.create({
      data: {
        leadId: newLead.id,
        type: "PHONE",
        value: normPhone,
        sourceProvider: item.providerId,
        sourceUrl: item.sourceUrl,
      },
    });
  }

  if (item.email) {
    await prisma.contact.create({
      data: {
        leadId: newLead.id,
        type: "EMAIL",
        value: item.email.trim().toLowerCase(),
        sourceProvider: item.providerId,
        sourceUrl: item.sourceUrl,
        lawfulBasisNotes: "Publicly listed business email from provider",
      },
    });
  }

  if (item.instagramUrl) {
    await prisma.contact.create({
      data: {
        leadId: newLead.id,
        type: "INSTAGRAM",
        value: item.instagramUrl,
        sourceProvider: item.providerId,
        sourceUrl: item.sourceUrl,
      },
    });
  }

  if (item.facebookUrl) {
    await prisma.contact.create({
      data: {
        leadId: newLead.id,
        type: "FACEBOOK",
        value: item.facebookUrl,
        sourceProvider: item.providerId,
        sourceUrl: item.sourceUrl,
      },
    });
  }

  if (item.whatsappPhone) {
    await prisma.contact.create({
      data: {
        leadId: newLead.id,
        type: "WHATSAPP",
        value: item.whatsappPhone,
        sourceProvider: item.providerId,
        sourceUrl: item.sourceUrl,
      },
    });
  }

  // Associate with Campaign if applicable
  if (campaignId) {
    await prisma.campaignLead.create({
      data: {
        campaignId,
        leadId: newLead.id,
      },
    });
  }

  // Log activity
  await prisma.activity.create({
    data: {
      leadId: newLead.id,
      campaignId,
      type: "LEAD_DISCOVERED",
      description: `کسب‌وکار "${newLead.name}" از طریق "${item.providerId}" کشف و ذخیره شد.`,
      metadata: {
        providerId: item.providerId,
        initialScore: scoreResult.opportunityScore,
      },
    },
  });

  return {
    leadId: newLead.id,
    isNew: true,
    isDuplicate: false,
  };
}

