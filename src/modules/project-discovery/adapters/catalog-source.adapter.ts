import crypto from "crypto";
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
import { MasterSourceDefinition } from "../catalog/master-sources-catalog";
import logger from "@/lib/logger";

const USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";

type SearchEngineName = "serper" | "tavily" | "jina" | "firecrawl" | "google-rss";

export class CatalogSourceAdapter extends BaseProjectAdapter {
  sourceKey: string;
  sourceName: string;
  category: SourceCategory;
  capabilities: SourceCapabilities;
  definition: MasterSourceDefinition;

  private engineRotationIndex = 0;

  constructor(definition: MasterSourceDefinition) {
    super();
    this.definition = definition;
    this.sourceKey = definition.id;
    this.sourceName = `${definition.name} (${definition.categoryName})`;

    // Map catalog category types to domain SourceCategory
    const catMap: Record<string, SourceCategory> = {
      SOCIAL: "SOCIAL",
      FORUM: "FORUM",
      COMMUNITY: "FORUM",
      CLASSIFIED: "CLASSIFIED",
      PROCUREMENT: "PROCUREMENT",
      STARTUP: "OTHER",
      SEARCH_ENGINE: "OTHER",
      DIRECTORY: "OTHER",
    };
    this.category = catMap[definition.categoryType] || "OTHER";

    // Set poll interval: Category 13 (Middle East / Turkey) faster, global classifieds / RFP 600s, general directories 900s
    let pollInterval = 600;
    if (definition.categoryNumber === 13) {
      pollInterval = 300; // Turkey & Middle East: 5 minutes
    } else if (definition.categoryNumber === 19 || definition.categoryNumber === 20) {
      pollInterval = 450; // RFPs and Startup boards: 7.5 minutes
    }

    this.capabilities = {
      hasPagination: false,
      hasTimestamps: true,
      supportsIncremental: true,
      accessMethod: "API",
      countryCoverage: [definition.countryCode || "GLOBAL"],
      supportedLanguages: definition.languages && definition.languages.length > 0 ? definition.languages : ["en"],
      rateLimitRpm: 30,
      recommendedPollIntervalSeconds: pollInterval,
      requiresAuth: false,
      termsNotes: `Catalog source ${definition.id} for domain ${definition.domain}. Category ${definition.categoryNumber}: ${definition.categoryName}.`,
    };
  }

  /**
   * Pre-filter out seller / freelancer / agency self-promotions right at the source
   */
  private isSelfPromotion(title?: string, desc?: string): boolean {
    const text = `${title || ""} ${desc || ""}`.toLowerCase();

    // Explicit seller indicators
    if (
      /\b(\[for\s*hire\]|for\s*hire|hire\s*me|available\s*for\s*(hire|freelance|work|projects?))\b/i.test(text) ||
      /\b(i am|i'm)\s*a\s*(web\s*developer|web\s*designer|full\s*stack|frontend|backend|programmer)\b/i.test(text) ||
      /\b(my\s*portfolio|portfolio\s*:\s*https?:\/\/|check\s*out\s*my\s*portfolio)\b/i.test(text) ||
      /\b(offering\s*(my\s*)?services|accepting\s*new\s*clients|commissions\s*are\s*open)\b/i.test(text) ||
      /\b(i\s*can\s*(build|design|create)\s*(you\s*)?(a\s*)?website)\b/i.test(text) ||
      /\b(my\s*(hourly\s*)?rate\s*is|seeking\s*freelance\s*work)\b/i.test(text) ||
      /\b(طراحی\s*سایت\s*می‌پذیرم|پروژه\s*قبول\s*می‌کنم|بنده\s*طراح\s*سایت\s*هستم|انجام\s*کلیه\s*پروژه‌های\s*وب)\b/i.test(text) ||
      /\b(ich\s*biete\s*(ihnen\s*)?webdesign|ich\s*erstelle\s*(ihre\s*)?webseite|biete\s*homepage)\b/i.test(text) ||
      /\b(je\s*suis\s*développeur|création\s*de\s*sites\s*pour\s*vous|je\s*propose\s*mes\s*services)\b/i.test(text) ||
      /\b(soy\s*diseñador\s*web|ofrezco\s*mis\s*servicios|creo\s*tu\s*pagina\s*web)\b/i.test(text) ||
      /\b(я\s*веб-разработчик|делаю\s*сайты|создам\s*сайт\s*под\s*ключ)\b/i.test(text) ||
      /\b(مستعد\s*لتصميم\s*المواقع|أقدم\s*خدمات\s*تصميم\s*المواقع|مبرمج\s*متاح\s*للعمل)\b/i.test(text)
    ) {
      return true;
    }

    return false;
  }

  async checkHealth(): Promise<SourceHealthResult> {
    const start = Date.now();
    try {
      if (process.env.SERPER_API_KEY || process.env.TAVILY_API_KEY || process.env.JINA_API_KEY || process.env.FIRECRAWL_API_KEY) {
        return {
          status: "HEALTHY",
          message: `${this.definition.name} catalog adapter active with multi-engine rotating search`,
          latencyMs: Date.now() - start,
        };
      }

      return {
        status: "HEALTHY",
        message: `${this.definition.name} catalog search active via Google RSS fallback`,
        latencyMs: Date.now() - start,
      };
    } catch (err: any) {
      return {
        status: "DEGRADED",
        message: `Health check error: ${err.message}`,
        latencyMs: Date.now() - start,
      };
    }
  }

  async fetchLatest(options: FetchOptions): Promise<SourceFetchResult> {
    const allListings: RawDiscoveredListing[] = [];
    const limit = options.limit || 15;
    const query = this.definition.searchQuery;

    // Build list of configured search engines
    const configuredEngines: SearchEngineName[] = [];
    if (process.env.SERPER_API_KEY) configuredEngines.push("serper");
    if (process.env.TAVILY_API_KEY) configuredEngines.push("tavily");
    if (process.env.JINA_API_KEY) configuredEngines.push("jina");
    if (process.env.FIRECRAWL_API_KEY) configuredEngines.push("firecrawl");
    configuredEngines.push("google-rss"); // Always available

    const startIdx = this.engineRotationIndex % configuredEngines.length;
    this.engineRotationIndex++;

    const engineQueue: SearchEngineName[] = [];
    for (let i = 0; i < configuredEngines.length; i++) {
      engineQueue.push(configuredEngines[(startIdx + i) % configuredEngines.length]);
    }

    let fetchedResults: RawDiscoveredListing[] = [];

    for (const engine of engineQueue) {
      try {
        fetchedResults = await this.executeSearch(engine, query);
        if (fetchedResults.length > 0) {
          logger.info(`[CatalogSource:${this.sourceKey}] Succeeded using [${engine}] for "${query.slice(0, 35)}..." (${fetchedResults.length} items)`);
          break;
        }
      } catch (engineErr: any) {
        logger.warn(`[CatalogSource:${this.sourceKey}] Engine [${engine}] failed: ${engineErr.message}. Cascading...`);
      }
    }

    for (const listing of fetchedResults) {
      if (this.isSelfPromotion(listing.originalTitle, listing.originalDescription)) {
        logger.info(`[CatalogSource:${this.sourceKey}] Filtered self-promotion: "${listing.originalTitle.slice(0, 40)}"`);
        continue;
      }
      allListings.push(listing);
      if (allListings.length >= limit) break;
    }

    return {
      fetchedCount: allListings.length,
      listings: allListings,
      hasMore: false,
    };
  }

  private async executeSearch(engine: SearchEngineName, query: string): Promise<RawDiscoveredListing[]> {
    switch (engine) {
      case "serper":
        return this.searchWithSerper(query);
      case "tavily":
        return this.searchWithTavily(query);
      case "jina":
        return this.searchWithJina(query);
      case "firecrawl":
        return this.searchWithFirecrawl(query);
      case "google-rss":
      default:
        return this.searchWithGoogleRss(query);
    }
  }

  private sanitizeQueryForSerper(query: string): string {
    let clean = query;
    if (clean.includes(" OR ")) {
      const siteMatch = clean.match(/site:[^\s]+/i);
      const sitePart = siteMatch ? `${siteMatch[0]} ` : "";

      const quoteMatch = clean.match(/"([^"]+)"/);
      if (quoteMatch) {
        clean = `${sitePart}"${quoteMatch[1]}"`;
      } else {
        clean = clean.replace(/[\(\)]/g, "").split(" OR ")[0].trim();
      }
    }
    return clean;
  }

  private async searchWithSerper(query: string): Promise<RawDiscoveredListing[]> {
    const apiKey = process.env.SERPER_API_KEY;
    if (!apiKey) return [];

    const safeQuery = this.sanitizeQueryForSerper(query);
    const res = await fetch("https://google.serper.dev/search", {
      method: "POST",
      headers: {
        "X-API-KEY": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ q: safeQuery, num: 10 }),
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) throw new Error(`Serper HTTP ${res.status}`);
    const data = await res.json();
    const results: RawDiscoveredListing[] = [];

    for (const item of data.organic || []) {
      if (!item.link || !item.title) continue;
      const externalId = crypto.createHash("sha256").update(item.link).digest("hex").slice(0, 32);
      results.push({
        sourceKey: this.sourceKey,
        externalId,
        originalUrl: item.link,
        canonicalUrl: item.link,
        originalTitle: item.title,
        originalDescription: item.snippet || item.title,
        publishedAt: item.date ? new Date(item.date) : new Date(),
        rawMetadata: {
          query,
          source: "serper",
          catalogSourceId: this.definition.id,
          catalogDomain: this.definition.domain,
          categoryNumber: this.definition.categoryNumber,
          categoryName: this.definition.categoryName,
        },
      });
    }
    return results;
  }

  private async searchWithTavily(query: string): Promise<RawDiscoveredListing[]> {
    const apiKey = process.env.TAVILY_API_KEY;
    if (!apiKey) return [];

    const res = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: apiKey,
        query: query,
        max_results: 15,
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) throw new Error(`Tavily HTTP ${res.status}`);
    const data = await res.json();
    const results: RawDiscoveredListing[] = [];

    for (const item of data.results || []) {
      if (!item.url || !item.title) continue;
      const externalId = crypto.createHash("sha256").update(item.url).digest("hex").slice(0, 32);
      results.push({
        sourceKey: this.sourceKey,
        externalId,
        originalUrl: item.url,
        canonicalUrl: item.url,
        originalTitle: item.title,
        originalDescription: item.content || item.title,
        publishedAt: new Date(),
        rawMetadata: {
          query,
          source: "tavily",
          catalogSourceId: this.definition.id,
          catalogDomain: this.definition.domain,
          categoryNumber: this.definition.categoryNumber,
          categoryName: this.definition.categoryName,
        },
      });
    }
    return results;
  }

  private async searchWithJina(query: string): Promise<RawDiscoveredListing[]> {
    const apiKey = process.env.JINA_API_KEY;
    if (!apiKey) return [];

    const res = await fetch(`https://s.jina.ai/${encodeURIComponent(query)}`, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) throw new Error(`Jina AI HTTP ${res.status}`);
    const data = await res.json();
    const results: RawDiscoveredListing[] = [];

    for (const item of data.data || []) {
      if (!item.url || !item.title) continue;
      const externalId = crypto.createHash("sha256").update(item.url).digest("hex").slice(0, 32);
      results.push({
        sourceKey: this.sourceKey,
        externalId,
        originalUrl: item.url,
        canonicalUrl: item.url,
        originalTitle: item.title,
        originalDescription: item.description || item.content || item.title,
        publishedAt: new Date(),
        rawMetadata: {
          query,
          source: "jina-ai",
          catalogSourceId: this.definition.id,
          catalogDomain: this.definition.domain,
          categoryNumber: this.definition.categoryNumber,
          categoryName: this.definition.categoryName,
        },
      });
    }
    return results;
  }

  private async searchWithFirecrawl(query: string): Promise<RawDiscoveredListing[]> {
    const apiKey = process.env.FIRECRAWL_API_KEY;
    if (!apiKey) return [];

    const res = await fetch("https://api.firecrawl.dev/v1/search", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query, limit: 15 }),
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) throw new Error(`Firecrawl HTTP ${res.status}`);
    const data = await res.json();
    const results: RawDiscoveredListing[] = [];

    for (const item of data.data || []) {
      if (!item.url || !item.title) continue;
      const externalId = crypto.createHash("sha256").update(item.url).digest("hex").slice(0, 32);
      results.push({
        sourceKey: this.sourceKey,
        externalId,
        originalUrl: item.url,
        canonicalUrl: item.url,
        originalTitle: item.title,
        originalDescription: item.description || item.title,
        publishedAt: new Date(),
        rawMetadata: {
          query,
          source: "firecrawl",
          catalogSourceId: this.definition.id,
          catalogDomain: this.definition.domain,
          categoryNumber: this.definition.categoryNumber,
          categoryName: this.definition.categoryName,
        },
      });
    }
    return results;
  }

  private async searchWithGoogleRss(query: string): Promise<RawDiscoveredListing[]> {
    const encoded = encodeURIComponent(query);
    const url = `https://news.google.com/rss/search?q=${encoded}&hl=en-US&gl=US&ceid=US:en`;

    const res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) throw new Error(`Google RSS HTTP ${res.status}`);
    const xml = await res.text();
    const items = this.parseRssItems(xml);
    const results: RawDiscoveredListing[] = [];

    for (const item of items) {
      if (!item.title || !item.link) continue;
      const cleanDesc = item.description.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').trim();
      const cleanTitle = item.title.replace(/&amp;/g, "&").replace(/&quot;/g, '"').trim();
      const externalId = crypto.createHash("sha256").update(item.link || item.guid).digest("hex").slice(0, 32);

      results.push({
        sourceKey: this.sourceKey,
        externalId,
        originalUrl: item.link,
        canonicalUrl: item.link,
        originalTitle: cleanTitle,
        originalDescription: cleanDesc || cleanTitle,
        originalLanguage: this.definition.languages[0] || "en",
        countryCode: this.definition.countryCode || "GLOBAL",
        clientRaw: {
          sourceName: `${this.definition.name} Notice`,
        },
        publishedAt: item.pubDate ? new Date(item.pubDate) : new Date(),
        rawMetadata: {
          query,
          source: "google-news-rss",
          catalogSourceId: this.definition.id,
          catalogDomain: this.definition.domain,
          categoryNumber: this.definition.categoryNumber,
          categoryName: this.definition.categoryName,
          sourceName: item.sourceName,
        },
      });
    }
    return results;
  }

  async normalizeListing(raw: RawDiscoveredListing): Promise<NormalizedProjectListing> {
    const title = this.sanitizeText(raw.originalTitle);
    const description = this.sanitizeText(raw.originalDescription);
    const textCombined = `${title} ${description}`.toLowerCase();

    const techList: string[] = [];
    if (/wordpress|wp\b/.test(textCombined)) techList.push("WordPress");
    if (/shopify/.test(textCombined)) techList.push("Shopify");
    if (/react|next\.?js/.test(textCombined)) techList.push("React/Next.js");
    if (/php|laravel/.test(textCombined)) techList.push("PHP");
    if (/node|express/.test(textCombined)) techList.push("Node.js");
    if (/ui\/ux|figma/.test(textCombined)) techList.push("UI/UX");
    if (/seo\b/.test(textCombined)) techList.push("SEO");
    if (/webflow/.test(textCombined)) techList.push("Webflow");
    if (/bubble/.test(textCombined)) techList.push("Bubble");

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
      originalLanguage: raw.originalLanguage || this.definition.languages[0] || "en",
      countryCode: this.definition.countryCode || "GLOBAL",
      budgetType: "NOT_DISCLOSED",
      budgetCurrency: "USD",
      clientDisplayName: raw.clientRaw?.sourceName || `${this.definition.name} Client`,
      clientVerified: false,
      publishedAt: raw.publishedAt || new Date(),
      requiredSkills: techList,
      isEmploymentSignal: false,
      rawMetadata: {
        ...(raw.rawMetadata || {}),
        categoryNumber: this.definition.categoryNumber,
        categoryName: this.definition.categoryName,
        catalogSourceId: this.definition.id,
        canonicalUrl: this.definition.canonicalUrl,
      },
    };
  }

  private parseRssItems(xml: string): Array<{ title: string; link: string; description: string; pubDate: string; guid: string; sourceName?: string }> {
    const items: Array<{ title: string; link: string; description: string; pubDate: string; guid: string; sourceName?: string }> = [];
    const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
    let match: RegExpExecArray | null;

    while ((match = itemRegex.exec(xml)) !== null) {
      const block = match[1];
      const titleMatch = /<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/i.exec(block);
      const linkMatch = /<link>([\s\S]*?)<\/link>/i.exec(block);
      const descMatch = /<description>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/description>/i.exec(block);
      const pubDateMatch = /<pubDate>([\s\S]*?)<\/pubDate>/i.exec(block);
      const guidMatch = /<guid[^>]*>([\s\S]*?)<\/guid>/i.exec(block);
      const sourceMatch = /<source[^>]*>([\s\S]*?)<\/source>/i.exec(block);

      const title = titleMatch ? titleMatch[1].trim() : "";
      const link = linkMatch ? linkMatch[1].trim() : "";
      const description = descMatch ? descMatch[1].trim() : "";
      const pubDate = pubDateMatch ? pubDateMatch[1].trim() : "";
      const guid = guidMatch ? guidMatch[1].trim() : link;
      const sourceName = sourceMatch ? sourceMatch[1].trim() : undefined;

      if (title && link) {
        items.push({ title, link, description, pubDate, guid, sourceName });
      }
    }

    return items;
  }
}

export default CatalogSourceAdapter;

