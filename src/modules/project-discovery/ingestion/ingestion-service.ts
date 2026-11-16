import prisma from "@/lib/db/prisma";
import { RawDiscoveredListing, NormalizedProjectListing } from "../domain/types";
import { RawDiscoveredListingSchema, NormalizedProjectListingSchema } from "../schemas/listing.schema";
import { deduplicationService } from "../deduplication/deduplication-service";
import { contactExtractor } from "../contact-extraction/contact-extractor";
import { isCountryExcluded } from "@/lib/constants/geo-blacklist";
import logger from "@/lib/logger";

export interface IngestionOutcome {
  listingId: string;
  opportunityId: string;
  isNew: boolean;
  isDuplicate: boolean;
  matchReason?: string;
}

export class ProjectIngestionService {
  /**
   * Save discovered listing first, check deduplication, create/update Opportunity,
   * preserving full source provenance.
   */
  async ingestListing(
    raw: RawDiscoveredListing,
    normalized: NormalizedProjectListing
  ): Promise<IngestionOutcome> {
    // 0. Filter out explicitly excluded countries
    if (isCountryExcluded(raw.countryCode) || isCountryExcluded(normalized.countryCode)) {
      logger.info(
        `[ProjectIngestion] Skipping listing from excluded country: ${raw.countryCode || normalized.countryCode}`
      );
      return {
        listingId: "",
        opportunityId: "",
        isNew: false,
        isDuplicate: false,
        matchReason: `Excluded country (${raw.countryCode || normalized.countryCode})`,
      };
    }

    // 1. Validate schemas
    const rawVal = RawDiscoveredListingSchema.safeParse(raw);
    const normVal = NormalizedProjectListingSchema.safeParse(normalized);

    const validationStatus = rawVal.success && normVal.success ? "VALID" : "INVALID";
    const validationErrors = [
      ...(rawVal.success ? [] : rawVal.error.errors.map((e) => `Raw: ${e.path.join(".")}: ${e.message}`)),
      ...(normVal.success ? [] : normVal.error.errors.map((e) => `Norm: ${e.path.join(".")}: ${e.message}`)),
    ];

    // 2. Persist Raw DiscoveredListing BEFORE AI processing
    const discovered = await prisma.discoveredListing.upsert({
      where: {
        sourceKey_externalId: {
          sourceKey: raw.sourceKey,
          externalId: raw.externalId,
        },
      },
      create: {
        sourceKey: raw.sourceKey,
        externalId: raw.externalId,
        originalUrl: raw.originalUrl,
        canonicalUrl: raw.canonicalUrl || raw.originalUrl,
        originalTitle: raw.originalTitle,
        originalDescription: raw.originalDescription,
        originalLanguage: raw.originalLanguage || "en",
        countryCode: raw.countryCode || "GLOBAL",
        city: raw.city,
        budgetRaw: raw.budgetRaw,
        budgetAmount: raw.budgetAmount,
        budgetCurrency: raw.budgetCurrency,
        clientRaw: raw.clientRaw || {},
        publishedAt: raw.publishedAt || new Date(),
        firstSeenAt: new Date(),
        lastSeenAt: new Date(),
        rawMetadata: raw.rawMetadata || {},
        validationStatus,
        validationErrors,
        processingStatus: validationStatus === "VALID" ? "PENDING" : "REJECTED",
      },
      update: {
        lastSeenAt: new Date(),
        originalTitle: raw.originalTitle,
        originalDescription: raw.originalDescription,
        budgetRaw: raw.budgetRaw,
      },
    });

    if (validationStatus === "INVALID") {
      logger.warn(`[ProjectIngestion] Listing ${raw.sourceKey}:${raw.externalId} invalid`, { validationErrors });
      return {
        listingId: discovered.id,
        opportunityId: discovered.opportunityId || "",
        isNew: false,
        isDuplicate: false,
        matchReason: `Validation failed: ${validationErrors.join(", ")}`,
      };
    }

    // 3. Deduplication Check
    const dupCheck = await deduplicationService.findDuplicate(normalized);

    if (dupCheck.isDuplicate && dupCheck.matchedOpportunityId) {
      const oppId = dupCheck.matchedOpportunityId;

      // Update Opportunity last seen
      await prisma.opportunity.update({
        where: { id: oppId },
        data: { lastSeenAt: new Date() },
      });

      // Update DiscoveredListing with the opportunity link
      await prisma.discoveredListing.update({
        where: { id: discovered.id },
        data: {
          opportunityId: oppId,
          processingStatus: "ENRICHED",
        },
      });

      // Record ListingSourceReference to preserve multi-platform cross-posting
      await prisma.listingSourceReference.upsert({
        where: {
          opportunityId_listingId: {
            opportunityId: oppId,
            listingId: discovered.id,
          },
        },
        create: {
          opportunityId: oppId,
          listingId: discovered.id,
          sourceKey: raw.sourceKey,
          originalUrl: raw.originalUrl,
          publishedAt: raw.publishedAt || new Date(),
          firstSeenAt: new Date(),
          matchConfidence: dupCheck.confidence,
          matchReason: dupCheck.reason,
        },
        update: {},
      });

      logger.info(`[ProjectIngestion] Duplicate matched for ${raw.externalId} -> Opp ${oppId} (${dupCheck.reason})`);
      return {
        listingId: discovered.id,
        opportunityId: oppId,
        isNew: false,
        isDuplicate: true,
        matchReason: dupCheck.reason,
      };
    }

    // 4. Extract verified public direct contacts (zero hallucination)
    const contactResult = contactExtractor.extract(raw, normalized);

    // 5. Create Brand New Canonical Opportunity
    const oppType = normalized.isEmploymentSignal ? "EMPLOYMENT_SIGNAL" : "PROJECT_LISTING";

    const newOpp = await prisma.opportunity.create({
      data: {
        type: oppType as any,
        title: normalized.originalTitle,
        summary: (normalized.originalDescription || "").slice(0, 300),
        status: "NEW",
        priority: "MEDIUM",
        countryCode: normalized.countryCode || "GLOBAL",
        countryName: normalized.countryName || "Worldwide",
        city: normalized.city,
        firstSeenAt: normalized.publishedAt || new Date(),
        lastSeenAt: new Date(),
        hasDirectContact: contactResult.hasDirectContact,
        directContactScore: contactResult.directContactScore,
        primaryContactMethod: contactResult.primaryContact?.type,
        primaryContactValue: contactResult.primaryContact?.value,
        primaryContactUrl: contactResult.primaryContact?.sourceUrl,
        primaryContactVerificationStatus: contactResult.primaryContact?.verificationStatus || "UNVERIFIED",
        projectListing: {
          create: {
            sourcePlatform: normalized.sourceKey,
            externalListingId: normalized.externalId,
            canonicalUrl: normalized.canonicalUrl || normalized.originalUrl,
            originalUrl: normalized.originalUrl,
            fullDescription: normalized.originalDescription,
            budgetType: (normalized.budgetType as any) || "NOT_DISCLOSED",
            budgetMin: normalized.budgetMin,
            budgetMax: normalized.budgetMax,
            currency: normalized.budgetCurrency || "EUR",
            clientDisplayName: normalized.clientDisplayName,
            clientLocation: normalized.city,
            clientVerified: normalized.clientVerified ?? false,
            postedDate: normalized.publishedAt,
            deadline: normalized.deadline,
            listingStatus: "OPEN",
            requiredSkills: normalized.requiredSkills || [],
            isEmploymentSignal: normalized.isEmploymentSignal ?? false,
            hasDirectContact: contactResult.hasDirectContact,
            directContactScore: contactResult.directContactScore,
          },
        },
      },
    });

    // Save individual Contact records in database
    for (const c of contactResult.contacts) {
      await prisma.contact.create({
        data: {
          opportunityId: newOpp.id,
          type: c.type,
          value: c.value,
          sourceUrl: c.sourceUrl,
          sourceProvider: c.sourceProvider,
          verificationStatus: c.verificationStatus,
          isPublicBusinessContact: true,
        },
      }).catch((err) => {
        logger.warn(`[ProjectIngestion] Could not persist contact for ${newOpp.id}: ${err.message}`);
      });
    }

    // 6. Link DiscoveredListing to Opportunity
    await prisma.discoveredListing.update({
      where: { id: discovered.id },
      data: {
        opportunityId: newOpp.id,
        processingStatus: "PENDING",
      },
    });

    // 6. Create ListingSourceReference
    await prisma.listingSourceReference.create({
      data: {
        opportunityId: newOpp.id,
        listingId: discovered.id,
        sourceKey: raw.sourceKey,
        originalUrl: raw.originalUrl,
        publishedAt: raw.publishedAt || new Date(),
        firstSeenAt: new Date(),
        matchConfidence: 1.0,
        matchReason: "Primary discovery source",
      },
    });

    // 7. Create SourceRecord (for backward-compatible CRM listings)
    // Find or link to SourceRegistry if it exists
    const regSource = await prisma.sourceRegistry.findFirst({
      where: { id: { in: [normalized.sourceKey, "PRJ-F04", "PRJ-F05"] } },
    });
    if (regSource) {
      await prisma.sourceRecord.create({
        data: {
          opportunityId: newOpp.id,
          sourceRegistryId: regSource.id,
          externalId: normalized.externalId,
          originalUrl: normalized.originalUrl,
          retrievalMethod: "API",
          fieldProvenance: { title: normalized.sourceKey, url: normalized.sourceKey },
          permittedRawPayload: raw.rawMetadata || {},
        },
      }).catch(() => {});
    }

    logger.info(`[ProjectIngestion] Ingested new opportunity: "${newOpp.title}" (${newOpp.id}) from ${raw.sourceKey}`);
    return {
      listingId: discovered.id,
      opportunityId: newOpp.id,
      isNew: true,
      isDuplicate: false,
    };
  }
}

export const projectIngestionService = new ProjectIngestionService();
export default projectIngestionService;

