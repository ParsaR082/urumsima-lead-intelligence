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

const COMPLIANT_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36";

export class CraigslistGigAdapter extends BaseProjectAdapter {
  sourceKey = "craigslist-gigs";
  sourceName = "Craigslist Web & Computer Gigs (Classifieds)";
  category: SourceCategory = "CLASSIFIED";
  capabilities: SourceCapabilities = {
    hasPagination: false,
    hasTimestamps: true,
    supportsIncremental: true,
    accessMethod: "RSS",
    countryCoverage: ["US", "DE", "GB", "CA", "FR"],
    supportedLanguages: ["en", "de", "fr"],
    rateLimitRpm: 12,
    recommendedPollIntervalSeconds: 600,
    requiresAuth: false,
    termsNotes: "Monitors permitted public RSS feeds for local and remote computer/web gigs.",
  };

  private cities = [
    { code: "sfbay", country: "US", name: "San Francisco" },
    { code: "newyork", country: "US", name: "New York" },
    { code: "berlin", country: "DE", name: "Berlin" },
    { code: "london", country: "GB", name: "London" },
  ];

  async checkHealth(): Promise<SourceHealthResult> {
    const start = Date.now();
    try {
      const res = await fetch("https://sfbay.craigslist.org/search/cpg?format=rss", {
        headers: { "User-Agent": COMPLIANT_UA },
        signal: AbortSignal.timeout(5000),
      });

      if (!res.ok) {
        return {
          status: "DEGRADED",
          message: `Craigslist returned HTTP ${res.status}`,
          latencyMs: Date.now() - start,
        };
      }
      return {
        status: "HEALTHY",
        message: "Craigslist RSS operational",
        latencyMs: Date.now() - start,
      };
    } catch (err: any) {
      return {
        status: "DEGRADED",
        message: `Craigslist check: ${err.message}`,
        latencyMs: Date.now() - start,
      };
    }
  }

  async fetchLatest(options: FetchOptions): Promise<SourceFetchResult> {
    const allListings: RawDiscoveredListing[] = [];

    // Check target cities
    for (const city of this.cities) {
      try {
        const url = `https://${city.code}.craigslist.org/search/cpg?format=rss`;
        const res = await fetch(url, {
          headers: { "User-Agent": COMPLIANT_UA },
          signal: AbortSignal.timeout(6000),
        });

        if (res.ok) {
          const xml = await res.text();
          const items = this.parseRss(xml, city);
          allListings.push(...items);
        }
      } catch (err: any) {
        logger.warn(`[CraigslistAdapter] Failed fetching ${city.name}: ${err.message}`);
      }
    }

    return {
      listings: allListings,
      hasMore: false,
      fetchedCount: allListings.length,
    };
  }

  private parseRss(xml: string, city: { code: string; country: string; name: string }): RawDiscoveredListing[] {
    const listings: RawDiscoveredListing[] = [];
    const itemRegex = /<item rdf:about="([^"]*)">([\s\S]*?)<\/item>/gi;
    let match: RegExpExecArray | null;

    while ((match = itemRegex.exec(xml)) !== null) {
      const url = match[1];
      const itemContent = match[2];

      const titleMatch = itemContent.match(/<title>([\s\S]*?)<\/title>/i);
      const descMatch = itemContent.match(/<description>([\s\S]*?)<\/description>/i);
      const dateMatch = itemContent.match(/<dc:date>([\s\S]*?)<\/dc:date>/i);

      const title = this.sanitizeText(titleMatch ? titleMatch[1] : "");
      const description = this.sanitizeText(descMatch ? descMatch[1] : "");
      const publishedAt = dateMatch ? new Date(dateMatch[1].trim()) : new Date();

      if (title && url) {
        const extId = url.replace(/[^0-9]/g, "").slice(-20) || url;
        listings.push({
          sourceKey: this.sourceKey,
          externalId: `${city.code}-${extId}`,
          originalUrl: url,
          canonicalUrl: url,
          originalTitle: title,
          originalDescription: description,
          originalLanguage: city.country === "DE" ? "de" : "en",
          countryCode: city.country,
          city: city.name,
          publishedAt: isNaN(publishedAt.getTime()) ? new Date() : publishedAt,
          rawMetadata: { cityCode: city.code },
        });
      }
    }

    return listings;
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
      countryCode: raw.countryCode || "GLOBAL",
      countryName: raw.countryCode === "US" ? "United States" : raw.countryCode === "DE" ? "Germany" : "Worldwide",
      city: raw.city,
      budgetType: "NOT_DISCLOSED",
      budgetCurrency: raw.countryCode === "DE" ? "EUR" : "USD",
      clientVerified: false,
      publishedAt: raw.publishedAt,
      requiredSkills: [],
      isEmploymentSignal: false,
      rawMetadata: raw.rawMetadata || {},
    };
  }
}

