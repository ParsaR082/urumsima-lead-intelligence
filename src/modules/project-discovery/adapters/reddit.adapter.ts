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

export class RedditOpportunityAdapter extends BaseProjectAdapter {
  sourceKey = "reddit-opportunities";
  sourceName = "جوامع و انجمن‌های ردیت (Reddit Web, Dev & Freelance Subs)";
  category: SourceCategory = "SOCIAL";
  capabilities: SourceCapabilities = {
    hasPagination: false,
    hasTimestamps: true,
    supportsIncremental: true,
    accessMethod: "RSS",
    countryCoverage: ["GLOBAL", "US", "EU", "GB", "CA"],
    supportedLanguages: ["en"],
    rateLimitRpm: 30,
    recommendedPollIntervalSeconds: 180,
    requiresAuth: false,
    termsNotes: "Uses public Reddit multi-subreddit RSS streams with standard browser headers to avoid 403 blocks.",
  };

  private subredditsGroup1 = [
    "forhire",
    "WebDeveloperJobs",
    "ForHireFreelance",
    "hiredev",
    "websiteservices",
    "webdev",
  ];

  private subredditsGroup2 = [
    "Wordpress",
    "shopify",
    "woocommerce",
    "Frontend",
    "backend",
    "UXDesign",
    "SaaS",
    "indiehackers",
  ];

  private currentGroupIndex = 0;

  async checkHealth(): Promise<SourceHealthResult> {
    const start = Date.now();
    try {
      const res = await fetch("https://www.reddit.com/r/forhire+WebDeveloperJobs/new/.rss", {
        headers: {
          "User-Agent": USER_AGENT,
          Accept: "application/rss+xml, text/xml, */*",
        },
        signal: AbortSignal.timeout(6000),
      });

      if (!res.ok) {
        return {
          status: "DEGRADED",
          message: `Reddit RSS returned HTTP ${res.status}`,
          latencyMs: Date.now() - start,
        };
      }
      return {
        status: "HEALTHY",
        message: "Reddit multi-sub RSS operational",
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
    const limit = options.limit || 25;

    const group = this.currentGroupIndex === 0 ? this.subredditsGroup1 : this.subredditsGroup2;
    this.currentGroupIndex = (this.currentGroupIndex + 1) % 2;

    const multiSub = group.join("+");
    const url = `https://www.reddit.com/r/${multiSub}/new/.rss`;

    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent": USER_AGENT,
          Accept: "application/rss+xml, text/xml, */*",
        },
        signal: AbortSignal.timeout(8000),
      });

      if (!res.ok) {
        return {
          fetchedCount: 0,
          listings: [],
          hasMore: false,
        };
      }

      const xml = await res.text();
      const entryRegex = /<entry>([\s\S]*?)<\/entry>/gi;
      let match: RegExpExecArray | null;

      while ((match = entryRegex.exec(xml)) !== null) {
        const block = match[1];
        const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(block);
        const linkMatch = /<link href="([^"]+)"/i.exec(block);
        const authorMatch = /<author><name>([^<]+)<\/name>/i.exec(block);
        const contentMatch = /<content[^>]*>([\s\S]*?)<\/content>/i.exec(block);
        const updatedMatch = /<updated>([^<]+)<\/updated>/i.exec(block);

        if (!titleMatch || !linkMatch) continue;

        let title = titleMatch[1].replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
        const link = linkMatch[1];
        const author = authorMatch ? authorMatch[1].trim() : "/u/reddit_user";
        const publishedAt = updatedMatch ? new Date(updatedMatch[1]) : new Date();

        let rawContent = contentMatch ? contentMatch[1] : "";
        // Decode HTML entities
        rawContent = rawContent
          .replace(/&lt;/g, "<")
          .replace(/&gt;/g, ">")
          .replace(/&amp;/g, "&")
          .replace(/&quot;/g, '"')
          .replace(/&#39;/g, "'")
          .replace(/<[^>]+>/g, " ")
          .trim();

        const lowerTitle = title.toLowerCase();

        // Skip worker self-promotion ("[For Hire]", "[for hire]")
        if (lowerTitle.includes("[for hire]") || lowerTitle.includes("[forhire]")) {
          continue;
        }

        // Determine external ID from link permalink
        const permalinkParts = link.split("/");
        const externalId = permalinkParts[permalinkParts.length - 2] || Buffer.from(link).toString("base64").slice(0, 20);

        allListings.push({
          sourceKey: this.sourceKey,
          externalId,
          originalUrl: link,
          canonicalUrl: link,
          originalTitle: this.sanitizeText(title),
          originalDescription: this.sanitizeText(rawContent || title),
          originalLanguage: "en",
          countryCode: "GLOBAL",
          clientRaw: {
            author,
            permalink: link,
          },
          publishedAt,
          rawMetadata: {
            subreddits: multiSub,
            author,
          },
        });

        if (allListings.length >= limit) break;
      }
    } catch (err: any) {
      logger.warn(`[RedditAdapter] Multi-sub fetch failed for ${multiSub}: ${err.message}`);
    }

    return {
      fetchedCount: allListings.length,
      listings: allListings,
      hasMore: false,
    };
  }

  async normalizeListing(raw: RawDiscoveredListing): Promise<NormalizedProjectListing> {
    const title = this.sanitizeText(raw.originalTitle);
    const description = this.sanitizeText(raw.originalDescription);
    const textCombined = `${title} ${description}`.toLowerCase();

    const techList: string[] = [];
    if (/wordpress/.test(textCombined)) techList.push("WordPress");
    if (/react|next\.?js/.test(textCombined)) techList.push("React/Next.js");
    if (/shopify/.test(textCombined)) techList.push("Shopify");
    if (/woocommerce/.test(textCombined)) techList.push("WooCommerce");
    if (/php|laravel/.test(textCombined)) techList.push("PHP");
    if (/node|express/.test(textCombined)) techList.push("Node.js");
    if (/ui|ux|figma/.test(textCombined)) techList.push("UI/UX");
    if (/seo/.test(textCombined)) techList.push("SEO");

    if (techList.length === 0) {
      techList.push("Web Development");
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
      clientDisplayName: raw.clientRaw?.author || "Reddit User",
      clientVerified: false,
      publishedAt: raw.publishedAt || new Date(),
      requiredSkills: techList,
      isEmploymentSignal: false,
      rawMetadata: raw.rawMetadata || {},
    };
  }
}
export default RedditOpportunityAdapter;
