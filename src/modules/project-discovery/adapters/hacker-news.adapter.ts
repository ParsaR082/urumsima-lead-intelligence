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

const USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";

export class HackerNewsWhoIsHiringAdapter extends BaseProjectAdapter {
  sourceKey = "hackernews-freelance";
  sourceName = "هکرنیوز فریلنس و توسعه وب (Hacker News Live Freelance Stream)";
  category: SourceCategory = "FORUM";
  capabilities: SourceCapabilities = {
    hasPagination: false,
    hasTimestamps: true,
    supportsIncremental: true,
    accessMethod: "API",
    countryCoverage: ["GLOBAL", "US", "EU"],
    supportedLanguages: ["en"],
    rateLimitRpm: 60,
    recommendedPollIntervalSeconds: 180,
    requiresAuth: false,
    termsNotes: "Uses official Algolia Hacker News real-time search API for freelance and contract requests.",
  };

  async checkHealth(): Promise<SourceHealthResult> {
    const start = Date.now();
    try {
      const res = await fetch("https://hn.algolia.com/api/v1/search_by_date?query=freelance&tags=comment&hitsPerPage=1", {
        headers: { "User-Agent": USER_AGENT },
        signal: AbortSignal.timeout(5000),
      });

      if (!res.ok) {
        return {
          status: "DEGRADED",
          message: `HN Algolia API returned HTTP ${res.status}`,
          latencyMs: Date.now() - start,
        };
      }
      return {
        status: "HEALTHY",
        message: "Hacker News live stream operational",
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
    const limit = Math.min(options.limit || 20, 30);
    const listings: RawDiscoveredListing[] = [];

    const queries = ["freelance website", "who is hiring freelance", "seeking contractor"];
    const query = queries[Math.floor(Math.random() * queries.length)];

    try {
      const url = `https://hn.algolia.com/api/v1/search_by_date?query=${encodeURIComponent(query)}&tags=comment&hitsPerPage=${limit}`;
      const res = await fetch(url, {
        headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
        signal: AbortSignal.timeout(7000),
      });

      if (res.ok) {
        const json = await res.json();
        const hits: any[] = json.hits || [];

        for (const item of hits) {
          const rawComment = item.comment_text || "";
          if (!rawComment || rawComment.length < 30) continue;

          // Decode HTML
          const text = rawComment
            .replace(/<[^>]+>/g, " ")
            .replace(/&amp;/g, "&")
            .replace(/&quot;/g, '"')
            .replace(/&#x27;/g, "'")
            .replace(/&#x2F;/g, "/")
            .trim();

          const lowerText = text.toLowerCase();

          // 1. Immediately skip developer self-promotions ("Seeking Work")
          const isSeekingWork =
            lowerText.includes("seeking work") ||
            lowerText.includes("seeking contract work") ||
            lowerText.includes("seeking freelance work") ||
            lowerText.includes("seeking remote work") ||
            lowerText.includes("available for hire") ||
            lowerText.includes("hire me") ||
            lowerText.includes("check my portfolio") ||
            /^\s*(location\s*:|remote\s*:|technologies\s*:|willing to relocate\s*:|resume\s*:|portfolio\s*:)/im.test(text);

          if (isSeekingWork) continue;

          // 2. Require genuine client hiring or contract opportunity signal
          const isHiring =
            lowerText.includes("seeking freelancer") ||
            lowerText.includes("who is hiring") ||
            lowerText.includes("we are hiring") ||
            lowerText.includes("we're hiring") ||
            lowerText.includes("contractor needed") ||
            lowerText.includes("looking for a developer") ||
            lowerText.includes("looking for developer") ||
            lowerText.includes("need a developer") ||
            lowerText.includes("need a web") ||
            lowerText.includes("need an agency") ||
            (lowerText.includes("hiring") && (lowerText.includes("freelance") || lowerText.includes("contract") || lowerText.includes("project")));

          if (!isHiring) continue;

          const lines = text.split("\n").map((l: string) => l.trim()).filter((l: string) => l.length > 0);
          const firstLine = lines[0]?.slice(0, 90) || "Hacker News Freelance Request";
          const title = firstLine.includes("|") ? firstLine : `HN: ${firstLine}`;

          const itemUrl = `https://news.ycombinator.com/item?id=${item.objectID}`;
          const publishedAt = item.created_at ? new Date(item.created_at) : new Date();

          listings.push({
            sourceKey: this.sourceKey,
            externalId: String(item.objectID),
            originalUrl: itemUrl,
            canonicalUrl: itemUrl,
            originalTitle: this.sanitizeText(title),
            originalDescription: this.sanitizeText(text),
            originalLanguage: "en",
            countryCode: "GLOBAL",
            clientRaw: {
              author: item.author,
              storyTitle: item.story_title,
              storyUrl: item.story_url,
            },
            publishedAt,
            rawMetadata: {
              storyId: item.story_id,
              author: item.author,
              points: item.points,
            },
          });

          if (listings.length >= limit) break;
        }
      }
    } catch (err: any) {
      logger.warn(`[HackerNewsAdapter] Algolia search failed: ${err.message}`);
    }

    return {
      fetchedCount: listings.length,
      listings,
      hasMore: false,
    };
  }

  async normalizeListing(raw: RawDiscoveredListing): Promise<NormalizedProjectListing> {
    const title = this.sanitizeText(raw.originalTitle);
    const description = this.sanitizeText(raw.originalDescription);
    const textCombined = `${title} ${description}`.toLowerCase();

    const techList: string[] = [];
    if (/react|next\.?js/.test(textCombined)) techList.push("React/Next.js");
    if (/typescript|javascript/.test(textCombined)) techList.push("TypeScript");
    if (/python|django|fastapi/.test(textCombined)) techList.push("Python");
    if (/node|express/.test(textCombined)) techList.push("Node.js");
    if (/postgres|database|sql/.test(textCombined)) techList.push("PostgreSQL");
    if (/wordpress/.test(textCombined)) techList.push("WordPress");
    if (/ui|ux|frontend/.test(textCombined)) techList.push("Frontend/UI");

    if (techList.length === 0) {
      techList.push("Full-Stack Web Development");
    }

    return {
      sourceKey: this.sourceKey,
      externalId: raw.externalId,
      originalUrl: raw.originalUrl,
      canonicalUrl: raw.canonicalUrl || raw.originalUrl,
      originalTitle: title,
      originalDescription: description,
      originalLanguage: "en",
      countryCode: "GLOBAL",
      budgetType: "NOT_DISCLOSED",
      budgetCurrency: "USD",
      clientDisplayName: raw.clientRaw?.author ? `HN: ${raw.clientRaw.author}` : "Hacker News User",
      clientVerified: false,
      publishedAt: raw.publishedAt || new Date(),
      requiredSkills: techList,
      isEmploymentSignal: false,
      rawMetadata: raw.rawMetadata || {},
    };
  }
}
export default HackerNewsWhoIsHiringAdapter;
