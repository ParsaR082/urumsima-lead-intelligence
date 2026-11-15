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

const COMPLIANT_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

export class WeWorkRemotelyProjectAdapter extends BaseProjectAdapter {
  sourceKey = "weworkremotely-projects";
  sourceName = "We Work Remotely Programming & Contract Projects";
  category: SourceCategory = "JOB_BOARD";
  capabilities: SourceCapabilities = {
    hasPagination: false,
    hasTimestamps: true,
    supportsIncremental: true,
    accessMethod: "RSS",
    countryCoverage: ["GLOBAL", "US", "EU", "GB", "CA"],
    supportedLanguages: ["en"],
    rateLimitRpm: 15,
    recommendedPollIntervalSeconds: 600,
    requiresAuth: false,
    termsNotes: "Monitors official public RSS feed for remote programming contracts and tech projects.",
  };

  async checkHealth(): Promise<SourceHealthResult> {
    const start = Date.now();
    try {
      const feedUrl = "https://weworkremotely.com/categories/remote-programming-jobs.rss";
      const res = await fetch(feedUrl, {
        headers: {
          "User-Agent": COMPLIANT_UA,
          Accept: "application/rss+xml, application/xml, text/xml",
        },
        signal: AbortSignal.timeout(6000),
      });

      if (!res.ok) {
        return {
          status: "DEGRADED",
          message: `We Work Remotely RSS returned HTTP ${res.status}`,
          latencyMs: Date.now() - start,
        };
      }

      return {
        status: "HEALTHY",
        message: "We Work Remotely RSS feed operational",
        latencyMs: Date.now() - start,
      };
    } catch (err: any) {
      return {
        status: "DEGRADED",
        message: `We Work Remotely check failed: ${err.message}`,
        latencyMs: Date.now() - start,
      };
    }
  }

  async fetchLatest(options: FetchOptions): Promise<SourceFetchResult> {
    const feedUrl = "https://weworkremotely.com/categories/remote-programming-jobs.rss";

    try {
      const res = await fetch(feedUrl, {
        headers: {
          "User-Agent": COMPLIANT_UA,
          Accept: "application/rss+xml, application/xml, text/xml",
        },
        signal: AbortSignal.timeout(10000),
      });

      if (!res.ok) {
        throw new Error(`We Work Remotely RSS returned HTTP ${res.status}`);
      }

      const xmlText = await res.text();
      const listings = this.parseRssXml(xmlText);
      const limit = Math.min(options.limit || 20, listings.length);

      return {
        listings: listings.slice(0, limit),
        hasMore: false,
        fetchedCount: limit,
      };
    } catch (err: any) {
      logger.warn(`[WeWorkRemotelyAdapter] Fetch failed: ${err.message}`);
      return {
        listings: [],
        hasMore: false,
        fetchedCount: 0,
      };
    }
  }

  private parseRssXml(xml: string): RawDiscoveredListing[] {
    const listings: RawDiscoveredListing[] = [];
    const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
    let match: RegExpExecArray | null;

    while ((match = itemRegex.exec(xml)) !== null) {
      const itemContent = match[1];

      const titleMatch = itemContent.match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/i);
      const linkMatch = itemContent.match(/<link>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/link>/i);
      const descMatch = itemContent.match(/<description>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/description>/i);
      const pubDateMatch = itemContent.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);
      const guidMatch = itemContent.match(/<guid[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/guid>/i);

      const rawTitle = titleMatch ? titleMatch[1].trim() : "Untitled Remote Opportunity";
      const originalUrl = linkMatch ? linkMatch[1].trim() : "";
      const rawDesc = descMatch ? descMatch[1].trim() : "";
      const guid = guidMatch ? guidMatch[1].trim() : originalUrl;

      let publishedAt: Date | undefined;
      if (pubDateMatch) {
        const d = new Date(pubDateMatch[1].trim());
        if (!isNaN(d.getTime())) {
          publishedAt = d;
        }
      }

      // Title often has format "CompanyName: Job Title"
      let companyName: string | undefined;
      let cleanTitle = rawTitle;
      if (rawTitle.includes(":")) {
        const parts = rawTitle.split(":");
        companyName = parts[0].trim();
        cleanTitle = parts.slice(1).join(":").trim();
      }

      listings.push({
        sourceKey: this.sourceKey,
        externalId: guid,
        originalUrl,
        canonicalUrl: originalUrl,
        originalTitle: this.sanitizeText(cleanTitle),
        originalDescription: this.sanitizeText(rawDesc),
        originalLanguage: "en",
        countryCode: "GLOBAL",
        clientRaw: {
          companyName,
        },
        publishedAt: publishedAt || new Date(),
        rawMetadata: {
          companyName,
          guid,
        },
      });
    }

    return listings;
  }

  async normalizeListing(raw: RawDiscoveredListing): Promise<NormalizedProjectListing> {
    const text = `${raw.originalTitle} ${raw.originalDescription || ""}`.toLowerCase();
    const isExplicitContract =
      /\b(contractor|freelance|b2b contract|c2c|1099|hourly contract)\b/i.test(text);
    const hasEmploymentTerms =
      /\b(full-time|full time|permanent|annual salary|base salary|401k|401\(k\)|benefits|health insurance|pto|paid time off|join our team|we are hiring|we're hiring)\b/i.test(text);

    // We Work Remotely is a remote employment job board; default to employment unless strictly marked as B2B/freelance contract
    const isEmploymentSignal = !isExplicitContract || hasEmploymentTerms;

    return {
      sourceKey: this.sourceKey,
      externalId: raw.externalId,
      originalUrl: raw.originalUrl,
      canonicalUrl: raw.canonicalUrl || raw.originalUrl,
      originalTitle: raw.originalTitle,
      originalDescription: raw.originalDescription,
      originalLanguage: raw.originalLanguage || "en",
      countryCode: raw.countryCode || "GLOBAL",
      countryName: "Worldwide (Remote)",
      budgetType: "NOT_DISCLOSED",
      budgetCurrency: "USD",
      clientDisplayName: raw.clientRaw?.companyName || "WWR Partner",
      clientLocation: "Worldwide",
      clientVerified: true,
      publishedAt: raw.publishedAt,
      requiredSkills: [],
      isEmploymentSignal,
      rawMetadata: raw.rawMetadata || {},
    };
  }
}

