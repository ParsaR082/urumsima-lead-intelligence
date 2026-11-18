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

export class MastodonProjectAdapter extends BaseProjectAdapter {
  sourceKey = "mastodon-social";
  sourceName = "ماستودون و شبکه‌های غیرمتمرکز (Mastodon Fediverse Tech & Freelance)";
  category: SourceCategory = "SOCIAL";
  capabilities: SourceCapabilities = {
    hasPagination: true,
    hasTimestamps: true,
    supportsIncremental: true,
    accessMethod: "API",
    countryCoverage: ["GLOBAL", "EU", "US"],
    supportedLanguages: ["en", "de", "fr"],
    rateLimitRpm: 60,
    recommendedPollIntervalSeconds: 180,
    requiresAuth: false,
    termsNotes: "Uses open public Mastodon/Fediverse REST API tag timelines without requiring authentication.",
  };

  private tags = ["hiring", "job", "freelancejob", "contractjob", "needdev"];

  async checkHealth(): Promise<SourceHealthResult> {
    const start = Date.now();
    try {
      const res = await fetch("https://mastodon.social/api/v1/timelines/tag/hiring?limit=1", {
        headers: { "User-Agent": USER_AGENT },
        signal: AbortSignal.timeout(5000),
      });

      if (!res.ok) {
        return {
          status: "DEGRADED",
          message: `Mastodon returned HTTP ${res.status}`,
          latencyMs: Date.now() - start,
        };
      }
      return {
        status: "HEALTHY",
        message: "Mastodon Fediverse API operational",
        latencyMs: Date.now() - start,
      };
    } catch (err: any) {
      return {
        status: "DEGRADED",
        message: `Mastodon check: ${err.message}`,
        latencyMs: Date.now() - start,
      };
    }
  }

  async fetchLatest(options: FetchOptions): Promise<SourceFetchResult> {
    const allListings: RawDiscoveredListing[] = [];
    const limit = options.limit || 20;

    for (const tag of this.tags) {
      try {
        const url = `https://mastodon.social/api/v1/timelines/tag/${tag}?limit=15`;
        const res = await fetch(url, {
          headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
          signal: AbortSignal.timeout(6000),
        });

        if (!res.ok) continue;

        const posts: any[] = await res.json();
        if (!Array.isArray(posts)) continue;

        for (const post of posts) {
          if (!post.id || !post.content) continue;

          // Strip HTML tags from Mastodon content
          const cleanText = post.content.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
          if (cleanText.length < 20) continue;

          // Skip candidate / developer self-promotions
          const isSelfPromo =
            /\b(forhire|hireme|available for hire|web developer from|my portfolio|check out my work|i build websites|looking for work|looking for gigs|followers|posts,\s*\d+\s*following)\b/i.test(cleanText) ||
            /\b(i am a|i'm a)\s*(developer|designer|freelancer)\b/i.test(cleanText);

          if (isSelfPromo) continue;

          // Require buyer / hiring intent
          const hasHiringSignal =
            /\b(hiring|looking for a|need a|seeking a|contractor needed|we're looking|we need|freelance gig|open position|contract role)\b/i.test(cleanText);

          if (!hasHiringSignal) continue;

          // Generate title from first line or up to 80 chars
          const firstLine = cleanText.split("\n")[0].slice(0, 90).trim();
          const title = firstLine || `Mastodon Opportunity (#${tag})`;

          allListings.push({
            sourceKey: this.sourceKey,
            externalId: String(post.id),
            originalUrl: post.url || `https://mastodon.social/@${post.account?.username}/${post.id}`,
            canonicalUrl: post.url || `https://mastodon.social/@${post.account?.username}/${post.id}`,
            originalTitle: title,
            originalDescription: cleanText,
            originalLanguage: post.language || "en",
            countryCode: "GLOBAL",
            clientRaw: {
              account: post.account?.acct,
              displayName: post.account?.display_name || post.account?.username,
              url: post.account?.url,
            },
            publishedAt: post.created_at ? new Date(post.created_at) : new Date(),
            rawMetadata: {
              tag,
              repliesCount: post.replies_count,
              reblogsCount: post.reblogs_count,
              favouritesCount: post.favourites_count,
              authorUrl: post.account?.url,
            },
          });

          if (allListings.length >= limit) break;
        }
      } catch (err: any) {
        logger.warn(`[MastodonAdapter] Tag #${tag} fetch failed: ${err.message}`);
      }

      if (allListings.length >= limit) break;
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
    if (/react|next/.test(textCombined)) techList.push("React/Next.js");
    if (/shopify/.test(textCombined)) techList.push("Shopify");
    if (/vue|nuxt/.test(textCombined)) techList.push("Vue/Nuxt");
    if (/node|python/.test(textCombined)) techList.push("Backend");
    if (/ui|ux|design/.test(textCombined)) techList.push("UI/UX");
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
      originalLanguage: raw.originalLanguage || "en",
      countryCode: "GLOBAL",
      budgetType: "NOT_DISCLOSED",
      budgetCurrency: "USD",
      clientDisplayName: raw.clientRaw?.displayName || raw.clientRaw?.account || "Fediverse User",
      clientVerified: false,
      publishedAt: raw.publishedAt || new Date(),
      requiredSkills: techList,
      isEmploymentSignal: false,
      rawMetadata: raw.rawMetadata || {},
    };
  }
}
export default MastodonProjectAdapter;
