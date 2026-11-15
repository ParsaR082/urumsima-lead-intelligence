import prisma from "@/lib/db/prisma";
import { NormalizedProjectListing } from "../domain/types";
import logger from "@/lib/logger";

export interface DuplicateMatchResult {
  isDuplicate: boolean;
  matchType?: "EXACT_SOURCE_ID" | "CANONICAL_URL" | "TITLE_SIMILARITY";
  matchedOpportunityId?: string;
  matchedListingId?: string;
  confidence: number;
  reason?: string;
}

export class DeduplicationService {
  /**
   * Find duplicate project listings across sources using multi-signal matching
   */
  async findDuplicate(listing: NormalizedProjectListing): Promise<DuplicateMatchResult> {
    // Signal 1: Exact Source Key + External ID match in DiscoveredListing
    const exactListing = await prisma.discoveredListing.findUnique({
      where: {
        sourceKey_externalId: {
          sourceKey: listing.sourceKey,
          externalId: listing.externalId,
        },
      },
    });

    if (exactListing && exactListing.opportunityId) {
      return {
        isDuplicate: true,
        matchType: "EXACT_SOURCE_ID",
        matchedOpportunityId: exactListing.opportunityId,
        matchedListingId: exactListing.id,
        confidence: 1.0,
        reason: `Exact source ID match (${listing.sourceKey}:${listing.externalId})`,
      };
    }

    // Signal 2: Exact Canonical / Original URL match
    const targetUrl = listing.canonicalUrl || listing.originalUrl;
    if (targetUrl) {
      // Check existing project listing details
      const existingByUrl = await prisma.projectListingDetails.findFirst({
        where: {
          OR: [{ canonicalUrl: targetUrl }, { originalUrl: targetUrl }],
        },
        include: { opportunity: true },
      });

      if (existingByUrl && existingByUrl.opportunity) {
        return {
          isDuplicate: true,
          matchType: "CANONICAL_URL",
          matchedOpportunityId: existingByUrl.opportunity.id,
          confidence: 0.98,
          reason: `Exact URL match (${targetUrl})`,
        };
      }

      // Check existing listing references
      const existingRef = await prisma.listingSourceReference.findFirst({
        where: { originalUrl: targetUrl },
      });
      if (existingRef) {
        return {
          isDuplicate: true,
          matchType: "CANONICAL_URL",
          matchedOpportunityId: existingRef.opportunityId,
          matchedListingId: existingRef.listingId,
          confidence: 0.98,
          reason: `Cross-posted URL match (${targetUrl})`,
        };
      }
    }

    // Signal 3: Strong Probable Duplicate via Title & Client Token Similarity
    // Only search recent opportunities within the past 14 days
    const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 3600 * 1000);
    const normTitle = this.normalizeTitle(listing.originalTitle);

    if (normTitle.length >= 10) {
      const candidates = await prisma.opportunity.findMany({
        where: {
          type: { in: ["PROJECT_LISTING", "PROCUREMENT_NOTICE", "EMPLOYMENT_SIGNAL"] },
          firstSeenAt: { gte: fourteenDaysAgo },
        },
        select: {
          id: true,
          title: true,
          countryCode: true,
          projectListing: {
            select: {
              clientDisplayName: true,
              budgetMax: true,
            },
          },
        },
        take: 50,
      });

      for (const cand of candidates) {
        const candNormTitle = this.normalizeTitle(cand.title);
        const similarity = this.calculateJaccardSimilarity(normTitle, candNormTitle);

        if (similarity >= 0.85) {
          // Strong title similarity!
          return {
            isDuplicate: true,
            matchType: "TITLE_SIMILARITY",
            matchedOpportunityId: cand.id,
            confidence: similarity,
            reason: `High title similarity (${Math.round(similarity * 100)}% token overlap) with "${cand.title}"`,
          };
        }
      }
    }

    return {
      isDuplicate: false,
      confidence: 0,
    };
  }

  private normalizeTitle(title: string): string {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9\u0600-\u06FF\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  private calculateJaccardSimilarity(strA: string, strB: string): number {
    const tokensA = new Set(strA.split(" ").filter((t) => t.length > 2));
    const tokensB = new Set(strB.split(" ").filter((t) => t.length > 2));

    if (tokensA.size === 0 || tokensB.size === 0) return 0;

    let intersection = 0;
    for (const t of tokensA) {
      if (tokensB.has(t)) intersection++;
    }

    const union = new Set([...tokensA, ...tokensB]).size;
    return union > 0 ? intersection / union : 0;
  }
}

export const deduplicationService = new DeduplicationService();
export default deduplicationService;
