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

export class HackerNewsWhoIsHiringAdapter extends BaseProjectAdapter {
  sourceKey = "hackernews-freelance";
  sourceName = "Hacker News Freelance & Contract Requests";
  category: SourceCategory = "FORUM";
  capabilities: SourceCapabilities = {
    hasPagination: false,
    hasTimestamps: true,
    supportsIncremental: true,
    accessMethod: "API",
    countryCoverage: ["GLOBAL", "US", "EU"],
    supportedLanguages: ["en"],
    rateLimitRpm: 30,
    recommendedPollIntervalSeconds: 600,
    requiresAuth: false,
    termsNotes: "Uses official Firebase Hacker News API to monitor freelance requests.",
  };

  async checkHealth(): Promise<SourceHealthResult> {
    const start = Date.now();
    try {
      const res = await fetch("https://hacker-news.firebaseio.com/v0/maxitem.json", {
        headers: { "User-Agent": COMPLIANT_UA },
        signal: AbortSignal.timeout(5000),
      });

      if (!res.ok) {
        return {
          status: "DEGRADED",
          message: `HN API returned HTTP ${res.status}`,
          latencyMs: Date.now() - start,
        };
      }
      return {
        status: "HEALTHY",
        message: "Hacker News API operational",
        latencyMs: Date.now() - start,
      };
    } catch (err: any) {
      return {
        status: "DEGRADED",
        message: `HN check: ${err.message}`,
        latencyMs: Date.now() - start,
      };
    }
  }

  async fetchLatest(options: FetchOptions): Promise<SourceFetchResult> {
    const limit = Math.min(options.limit || 15, 30);
    const listings: RawDiscoveredListing[] = [];

    try {
      // 1. Resolve monthly threads from official 'whoishiring' account
      let targetIds: number[] = [];
      try {
        const userRes = await fetch("https://hacker-news.firebaseio.com/v0/user/whoishiring.json", {
          headers: { "User-Agent": COMPLIANT_UA },
          signal: AbortSignal.timeout(6000),
        });
        if (userRes.ok) {
          const userJson = await userRes.json();
          targetIds = (userJson.submitted || []).slice(0, 5);
        }
      } catch (err) {
        logger.warn("[HackerNewsAdapter] whoishiring user fetch failed, trying askstories fallback");
      }

      // Fallback to askstories if user resolution failed
      if (targetIds.length === 0) {
        const topStoriesRes = await fetch("https://hacker-news.firebaseio.com/v0/askstories.json", {
          headers: { "User-Agent": COMPLIANT_UA },
          signal: AbortSignal.timeout(6000),
        });
        if (topStoriesRes.ok) {
          const storyIds: number[] = await topStoriesRes.json();
          targetIds = storyIds.slice(0, 10);
        }
      }

      for (const id of targetIds) {
        const itemRes = await fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`, {
          headers: { "User-Agent": COMPLIANT_UA },
          signal: AbortSignal.timeout(4000),
        });

        if (itemRes.ok) {
          const item = await itemRes.json();
          if (item && item.title) {
            const titleLower = item.title.toLowerCase();
            if (
              titleLower.includes("freelancer") ||
              titleLower.includes("seeking freelancer") ||
              titleLower.includes("who is hiring")
            ) {
              // We found the thread! Get top comments
              const kids: number[] = (item.kids || []).slice(0, limit);
              for (const kidId of kids) {
                const commentRes = await fetch(`https://hacker-news.firebaseio.com/v0/item/${kidId}.json`, {
                  headers: { "User-Agent": COMPLIANT_UA },
                  signal: AbortSignal.timeout(3000),
                });
                if (commentRes.ok) {
                  const comment = await commentRes.json();
                  if (comment && comment.text && !comment.deleted && !comment.dead) {
                    const cleanText = this.sanitizeText(comment.text);
                    const firstLine = cleanText.split("\n")[0] || "Hacker News Freelance Request";
                    const url = `https://news.ycombinator.com/item?id=${kidId}`;

                    listings.push({
                      sourceKey: this.sourceKey,
                      externalId: String(kidId),
                      originalUrl: url,
                      canonicalUrl: url,
                      originalTitle: firstLine.slice(0, 120),
                      originalDescription: cleanText,
                      originalLanguage: "en",
                      countryCode: "GLOBAL",
                      clientRaw: { author: comment.by },
                      publishedAt: comment.time ? new Date(comment.time * 1000) : new Date(),
                      rawMetadata: { parentId: id, threadTitle: item.title },
                    });
                  }
                }
              }
              break;
            }
          }
        }
      }

      return {
        listings,
        hasMore: false,
        fetchedCount: listings.length,
      };
    } catch (err: any) {
      logger.warn(`[HNAdapter] Fetch failed: ${err.message}`);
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
      originalLanguage: "en",
      countryCode: "GLOBAL",
      countryName: "Worldwide",
      budgetType: "NOT_DISCLOSED",
      budgetCurrency: "USD",
      clientDisplayName: raw.clientRaw?.author ? `${raw.clientRaw.author}` : undefined,
      clientVerified: false,
      publishedAt: raw.publishedAt,
      requiredSkills: [],
      isEmploymentSignal: false,
      rawMetadata: raw.rawMetadata || {},
    };
  }
}

