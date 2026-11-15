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

export class UpworkRssAdapter extends BaseProjectAdapter {
  sourceKey = "upwork-feed";
  sourceName = "Upwork Worldwide Freelance Feed";
  category: SourceCategory = "FREELANCE";
  capabilities: SourceCapabilities = {
    hasPagination: false,
    hasTimestamps: true,
    supportsIncremental: true,
    accessMethod: "RSS",
    countryCoverage: ["GLOBAL", "US", "EU", "GB", "CA", "AU"],
    supportedLanguages: ["en"],
    rateLimitRpm: 10,
    recommendedPollIntervalSeconds: 300,
    requiresAuth: false,
    termsNotes: "Monitors permitted public RSS search query feeds for freelance projects.",
  };

  async checkHealth(): Promise<SourceHealthResult> {
    const start = Date.now();
    try {
      const feedUrl = "https://www.upwork.com/ab/feed/jobs/rss?q=web+design&sort=recency";
      const res = await fetch(feedUrl, {
        headers: { "User-Agent": COMPLIANT_UA, Accept: "application/rss+xml, application/xml, text/xml" },
        signal: AbortSignal.timeout(6000),
      });

      if (!res.ok) {
        return {
          status: "DEGRADED",
          message: `Upwork feed returned HTTP ${res.status}`,
          latencyMs: Date.now() - start,
        };
      }
      return {
        status: "HEALTHY",
        message: "Upwork feed operational",
        latencyMs: Date.now() - start,
      };
    } catch (err: any) {
      return {
        status: "DEGRADED",
        message: `Upwork feed check: ${err.message}`,
        latencyMs: Date.now() - start,
      };
    }
  }

  async fetchLatest(options: FetchOptions): Promise<SourceFetchResult> {
    const query = encodeURIComponent((options.keywords && options.keywords.length > 0) ? options.keywords.join(" ") : "web development OR mobile app OR software development");
    const feedUrl = `https://www.upwork.com/ab/feed/jobs/rss?q=${query}&sort=recency`;

    try {
      const res = await fetch(feedUrl, {
        headers: { "User-Agent": COMPLIANT_UA, Accept: "application/rss+xml, application/xml, text/xml" },
        signal: AbortSignal.timeout(10000),
      });

      if (!res.ok) {
        throw new Error(`Upwork RSS returned HTTP ${res.status}`);
      }

      const xmlText = await res.text();
      const listings = this.parseRssXml(xmlText);

      return {
        listings,
        hasMore: false,
        fetchedCount: listings.length,
      };
    } catch (err: any) {
      logger.warn(`[UpworkRssAdapter] Fetch failed or blocked by CDN: ${err.message}`);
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

      const titleMatch = itemContent.match(/<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>/i) || itemContent.match(/<title>([\s\S]*?)<\/title>/i);
      const linkMatch = itemContent.match(/<link>([\s\S]*?)<\/link>/i);
      const guidMatch = itemContent.match(/<guid[^>]*>([\s\S]*?)<\/guid>/i);
      const descMatch = itemContent.match(/<description><!\[CDATA\[([\s\S]*?)\]\]><\/description>/i) || itemContent.match(/<description>([\s\S]*?)<\/description>/i);
      const pubDateMatch = itemContent.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);

      const title = this.sanitizeText(titleMatch ? titleMatch[1] : "");
      const link = linkMatch ? linkMatch[1].trim() : "";
      const guid = guidMatch ? guidMatch[1].trim() : link;
      const description = this.sanitizeText(descMatch ? descMatch[1] : "");
      const publishedAt = pubDateMatch ? new Date(pubDateMatch[1].trim()) : new Date();

      if (title && (link || guid)) {
        // Extract budget from description if present (e.g. Budget: $500 or Hourly Range: $20.00-$40.00)
        let budgetRaw: string | undefined;
        const budgetMatch = description.match(/Budget:\s*(\$[\d,]+)/i) || description.match(/Hourly Range:\s*(\$[\d,.]+\s*-\s*\$[\d,.]+)/i);
        if (budgetMatch) {
          budgetRaw = budgetMatch[1];
        }

        listings.push({
          sourceKey: this.sourceKey,
          externalId: guid.replace(/[^a-zA-Z0-9_-]/g, "").slice(-40) || guid,
          originalUrl: link,
          canonicalUrl: link,
          originalTitle: title,
          originalDescription: description,
          originalLanguage: "en",
          countryCode: "GLOBAL",
          budgetRaw,
          publishedAt: isNaN(publishedAt.getTime()) ? new Date() : publishedAt,
          rawMetadata: { guid },
        });
      }
    }

    return listings;
  }

  async normalizeListing(raw: RawDiscoveredListing): Promise<NormalizedProjectListing> {
    let budgetType: "FIXED" | "HOURLY" | "RANGE" | "NOT_DISCLOSED" = "NOT_DISCLOSED";
    let budgetMin: number | undefined;
    let budgetMax: number | undefined;

    if (raw.budgetRaw) {
      if (raw.budgetRaw.toLowerCase().includes("hourly")) {
        budgetType = "HOURLY";
      } else {
        budgetType = "FIXED";
      }

      const numbers = raw.budgetRaw.match(/\d+[\d.]*/g);
      if (numbers && numbers.length > 0) {
        const parsed = numbers.map(parseFloat).filter((n) => !isNaN(n) && n > 0);
        if (parsed.length === 1) {
          budgetMin = parsed[0];
          budgetMax = parsed[0];
        } else if (parsed.length >= 2) {
          budgetMin = Math.min(...parsed);
          budgetMax = Math.max(...parsed);
          budgetType = "RANGE";
        }
      }
    }

    return {
      sourceKey: this.sourceKey,
      externalId: raw.externalId,
      originalUrl: raw.originalUrl,
      canonicalUrl: raw.canonicalUrl || raw.originalUrl,
      originalTitle: raw.originalTitle,
      originalDescription: raw.originalDescription,
      originalLanguage: "en",
      countryCode: "GLOBAL",
      countryName: "Worldwide",
      budgetType,
      budgetAmount: budgetMax || budgetMin,
      budgetMin,
      budgetMax,
      budgetCurrency: "USD",
      clientVerified: false,
      publishedAt: raw.publishedAt,
      requiredSkills: [],
      isEmploymentSignal: false,
      rawMetadata: raw.rawMetadata || {},
    };
  }
}

