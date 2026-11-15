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

const COMPLIANT_UA = "web:UrumSima-Opportunity-Intelligence:v2.0 (by /u/urumsima_bot)";

export class RedditOpportunityAdapter extends BaseProjectAdapter {
  sourceKey = "reddit-opportunities";
  sourceName = "Reddit Developer Request Boards (r/forhire, r/freelance_forhire)";
  category: SourceCategory = "SOCIAL";
  capabilities: SourceCapabilities = {
    hasPagination: true,
    hasTimestamps: true,
    supportsIncremental: true,
    accessMethod: "API",
    countryCoverage: ["GLOBAL", "US", "EU", "GB", "CA"],
    supportedLanguages: ["en"],
    rateLimitRpm: 30,
    recommendedPollIntervalSeconds: 300,
    requiresAuth: false,
    termsNotes: "Uses Reddit public JSON feeds with compliant User-Agent headers.",
  };

  private subreddits = ["forhire", "freelance_forhire"];

  async checkHealth(): Promise<SourceHealthResult> {
    const start = Date.now();
    try {
      const res = await fetch("https://www.reddit.com/r/forhire/new.json?limit=1", {
        headers: { "User-Agent": COMPLIANT_UA, Accept: "application/json" },
        signal: AbortSignal.timeout(5000),
      });

      if (!res.ok) {
        return {
          status: "DEGRADED",
          message: `Reddit JSON returned HTTP ${res.status}`,
          latencyMs: Date.now() - start,
        };
      }
      return {
        status: "HEALTHY",
        message: "Reddit public API operational",
        latencyMs: Date.now() - start,
      };
    } catch (err: any) {
      return {
        status: "DEGRADED",
        message: `Reddit check: ${err.message}`,
        latencyMs: Date.now() - start,
      };
    }
  }

  async fetchLatest(options: FetchOptions): Promise<SourceFetchResult> {
    const allListings: RawDiscoveredListing[] = [];
    let nextAfter: string | undefined;

    for (const sub of this.subreddits) {
      try {
        const afterParam = options.cursor ? `&after=${encodeURIComponent(options.cursor)}` : "";
        const url = `https://www.reddit.com/r/${sub}/new.json?limit=25${afterParam}`;

        const res = await fetch(url, {
          headers: { "User-Agent": COMPLIANT_UA, Accept: "application/json" },
          signal: AbortSignal.timeout(8000),
        });

        if (res.ok) {
          const json = await res.json();
          const children: any[] = json.data?.children || [];
          nextAfter = json.data?.after || undefined;

          for (const item of children) {
            const d = item.data;
            if (!d) continue;

            const title = d.title || "";
            // Filter only [Hiring] posts, ignore [For Hire]
            const isHiring =
              title.toLowerCase().includes("[hiring]") ||
              (d.link_flair_text && d.link_flair_text.toLowerCase().includes("hiring"));

            if (isHiring) {
              const fullUrl = `https://reddit.com${d.permalink}`;
              const publishedAt = d.created_utc ? new Date(d.created_utc * 1000) : new Date();

              allListings.push({
                sourceKey: this.sourceKey,
                externalId: d.id,
                originalUrl: fullUrl,
                canonicalUrl: fullUrl,
                originalTitle: this.sanitizeText(title),
                originalDescription: this.sanitizeText(d.selftext),
                originalLanguage: "en",
                countryCode: "GLOBAL",
                clientRaw: {
                  author: d.author,
                },
                publishedAt,
                rawMetadata: {
                  subreddit: sub,
                  score: d.score,
                  numComments: d.num_comments,
                  flair: d.link_flair_text,
                },
              });
            }
          }
        }
      } catch (err: any) {
        logger.warn(`[RedditAdapter] Failed fetching r/${sub}: ${err.message}`);
      }
    }

    return {
      listings: allListings,
      nextCursor: nextAfter,
      hasMore: !!nextAfter,
      fetchedCount: allListings.length,
    };
  }

  async normalizeListing(raw: RawDiscoveredListing): Promise<NormalizedProjectListing> {
    // Check if budget is in title e.g. [$50/hr] or [$500]
    let budgetMin: number | undefined;
    let budgetMax: number | undefined;
    let budgetType: "FIXED" | "HOURLY" | "RANGE" | "NOT_DISCLOSED" = "NOT_DISCLOSED";

    const budgetMatch = raw.originalTitle.match(/\$(\d+)(?:\s*-\s*\$?(\d+))?(?:\/hr)?/i);
    if (budgetMatch) {
      const min = parseFloat(budgetMatch[1]);
      const max = budgetMatch[2] ? parseFloat(budgetMatch[2]) : undefined;
      budgetMin = min;
      budgetMax = max || min;
      budgetType = raw.originalTitle.toLowerCase().includes("/hr") ? "HOURLY" : (max ? "RANGE" : "FIXED");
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
      clientDisplayName: raw.clientRaw?.author ? `u/${raw.clientRaw.author}` : undefined,
      clientVerified: false,
      publishedAt: raw.publishedAt,
      requiredSkills: [],
      isEmploymentSignal: false,
      rawMetadata: raw.rawMetadata || {},
    };
  }
}

