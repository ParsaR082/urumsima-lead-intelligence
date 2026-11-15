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
        body: JSON.stringify({ q: "CPV=72000000", limit: 1 }),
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
      // CPV 72000000-5 = IT services: consulting, software development, Internet and support
      const body = {
        q: "CPV=72000000",
        fields: ["ND", "TI", "AB", "CY", "DT", "VALUE"],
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
        const noticeId = n.ND || String(Math.random());
        const originalUrl = `https://ted.europa.eu/en/notice/-/detail/${noticeId}`;
        const title = this.sanitizeText(n.TI?.en || n.TI?.de || Object.values(n.TI || {})[0] || "Public IT Contract");
        const summary = this.sanitizeText(n.AB?.en || n.AB?.de || Object.values(n.AB || {})[0] || "");
        const countryCode = n.CY || "EU";
        const publishedAt = n.DT ? new Date(n.DT) : new Date();

        return {
          sourceKey: this.sourceKey,
          externalId: noticeId,
          originalUrl,
          canonicalUrl: originalUrl,
          originalTitle: title,
          originalDescription: summary,
          originalLanguage: "en",
          countryCode,
          budgetRaw: n.VALUE ? `${n.VALUE} EUR` : undefined,
          budgetAmount: typeof n.VALUE === "number" ? n.VALUE : undefined,
          budgetCurrency: "EUR",
          publishedAt,
          rawMetadata: { cpv: "72000000", noticeData: n },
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

