import { BaseProjectAdapter } from "./base.adapter";
import {
  FetchOptions,
  NormalizedProjectListing,
  RawDiscoveredListing,
  SourceCapabilities,
  SourceCategory,
  SourceFetchResult,
  SourceHealthResult,
} from "../domain/types";
import logger from "@/lib/logger";

const COMPLIANT_UA = "UrumSima-Opportunity-Intelligence/2.0 (contact: info@urumsima.com)";

export class TedProcurementAdapter extends BaseProjectAdapter {
  sourceKey = "ted-procurement";
  sourceName = "EU Tenders Electronic Daily (Public Procurement)";
  category: SourceCategory = "PROCUREMENT";
  capabilities: SourceCapabilities = {
    hasPagination: true,
    hasTimestamps: true,
    supportsIncremental: true,
    accessMethod: "API",
    countryCoverage: ["EU", "DE", "FR", "IT", "ES", "NL", "PL"],
    supportedLanguages: ["en", "de", "fr"],
    rateLimitRpm: 15,
    recommendedPollIntervalSeconds: 900,
    requiresAuth: false,
    termsNotes: "Uses official European Union TED Public Procurement API for IT contract opportunities.",
  };

  async checkHealth(): Promise<SourceHealthResult> {
    const start = Date.now();
    try {
      const res = await fetch("https://api.ted.europa.eu/v3/notices/search", {
        method: "POST",
        headers: { "User-Agent": COMPLIANT_UA, "Content-Type": "application/json" },
        body: JSON.stringify({ query: "classification-cpv=72*", fields: ["publication-number"], limit: 1 }),
        signal: AbortSignal.timeout(6000),
      });

      if (!res.ok) {
        return {
          status: "DEGRADED",
          message: `EU TED API responded with HTTP ${res.status}`,
          latencyMs: Date.now() - start,
        };
      }
      return {
        status: "HEALTHY",
        message: "EU TED Procurement API operational",
        latencyMs: Date.now() - start,
      };
    } catch (err: any) {
      return {
        status: "DEGRADED",
        message: `EU TED check: ${err.message}`,
        latencyMs: Date.now() - start,
      };
    }
  }

  async fetchLatest(options: FetchOptions): Promise<SourceFetchResult> {
    const limit = Math.min(options.limit || 15, 30);
    const page = options.cursor ? parseInt(options.cursor, 10) : 1;

    try {
      // CPV 72* = IT services: consulting, software development, Internet and support
      const body = {
        query: "classification-cpv=72* SORT BY publication-date DESC",
        fields: ["publication-number", "notice-title", "buyer-name", "buyer-country", "publication-date"],
        limit,
        page,
      };

      const res = await fetch("https://api.ted.europa.eu/v3/notices/search", {
        method: "POST",
        headers: { "User-Agent": COMPLIANT_UA, "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(10000),
      });

      if (!res.ok) {
        throw new Error(`EU TED API returned HTTP ${res.status}`);
      }

      const json = await res.json();
      const notices: any[] = json.notices || [];

      const listings: RawDiscoveredListing[] = notices.map((n: any) => {
        const noticeId = n["publication-number"] || n.ND || String(Math.random());
        const originalUrl = n.links?.htmlDirect?.ENG || n.links?.html?.ENG || `https://ted.europa.eu/en/notice/-/detail/${noticeId}`;
        const titleObj = n["notice-title"] || n.TI || {};
        const title = this.sanitizeText(titleObj.eng || titleObj.en || titleObj.deu || titleObj.de || Object.values(titleObj)[0] || "Public IT Contract");
        const buyerName = n["buyer-name"]?.eng?.[0] || n["buyer-name"]?.deu?.[0] || (Object.values(n["buyer-name"] || {})[0] as any)?.[0] || undefined;
        const buyerCountry = Array.isArray(n["buyer-country"]) ? n["buyer-country"][0] : (n["buyer-country"] || "EU");
        
        let publishedAt = new Date();
        if (n["publication-date"]) {
          const cleanDateStr = String(n["publication-date"]).split("+")[0].split("Z")[0];
          const d = new Date(cleanDateStr);
          if (!isNaN(d.getTime())) publishedAt = d;
        }

        return {
          sourceKey: this.sourceKey,
          externalId: noticeId,
          originalUrl,
          canonicalUrl: originalUrl,
          originalTitle: title,
          originalDescription: `EU Public Procurement IT Notice ${noticeId} published by ${buyerName || "Public Sector Entity"} in ${buyerCountry}.`,
          originalLanguage: "en",
          countryCode: buyerCountry,
          budgetCurrency: "EUR",
          clientRaw: {
            companyName: buyerName,
            country: buyerCountry,
          },
          publishedAt,
          rawMetadata: {
            publicationNumber: noticeId,
            buyerName,
            buyerCountry,
          },
        };
      });

      const nextCursor = json.total && page * limit < json.total ? String(page + 1) : undefined;

      return {
        listings,
        nextCursor,
        hasMore: !!nextCursor,
        fetchedCount: listings.length,
      };
    } catch (err: any) {
      logger.warn(`[TedAdapter] Fetch failed: ${err.message}`);
      return {
        listings: [],
        hasMore: false,
        fetchedCount: 0,
      };
    }
  }

  async normalizeListing(raw: RawDiscoveredListing): Promise<NormalizedProjectListing> {
    return {
      sourceKey: this.sourceKey,
      externalId: raw.externalId,
      originalUrl: raw.originalUrl,
      canonicalUrl: raw.canonicalUrl || raw.originalUrl,
      originalTitle: raw.originalTitle,
      originalDescription: raw.originalDescription,
      originalLanguage: raw.originalLanguage || "en",
      countryCode: raw.countryCode || "EU",
      countryName: raw.countryCode === "DE" ? "Germany" : "European Union",
      city: undefined,
      budgetType: raw.budgetAmount ? "FIXED" : "NOT_DISCLOSED",
      budgetAmount: raw.budgetAmount,
      budgetCurrency: "EUR",
      clientDisplayName: "European Public Sector Authority",
      clientVerified: true,
      publishedAt: raw.publishedAt,
      requiredSkills: ["Public Procurement", "Software Development", "IT Services"],
      isEmploymentSignal: false,
      rawMetadata: raw.rawMetadata || {},
    };
  }
}

