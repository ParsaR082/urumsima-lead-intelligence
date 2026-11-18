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
import logger from "@/lib/logger";

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";

export class SahibindenProjectAdapter extends BaseProjectAdapter {
  sourceKey = "sahibinden-turkey";
  sourceName = "صاحیبیندن ترکیه (Sahibinden.com - آگهی‌های طراحی سایت، نرم‌افزار و پروژه‌های ترکیه)";
  category: SourceCategory = "CLASSIFIED";
  capabilities: SourceCapabilities = {
    hasPagination: false,
    hasTimestamps: true,
    supportsIncremental: true,
    accessMethod: "SCRAPE_PUBLIC",
    countryCoverage: ["TR"],
    supportedLanguages: ["tr"],
    rateLimitRpm: 30,
    recommendedPollIntervalSeconds: 180,
    requiresAuth: false,
    termsNotes: "Monitors Sahibinden.com listings, services, and Turkish web requests via secure endpoints and multi-engine radar.",
  };

  private searchQueries = [
    'site:sahibinden.com/ilan "web tasarım" OR "web sitesi"',
    'site:sahibinden.com/ilan "e-ticaret" OR "yazılım"',
    'site:sahibinden.com/ilan "özel yazılım" OR "mobil uygulama"',
    'site:sahibinden.com/hizmetler "web tasarım" OR "web sitesi"',
    'site:sahibinden.com/hizmetler "yazılım" OR "özel yazılım"',
    'site:sahibinden.com/is-ilanlari "web tasarımcısı" OR "yazılım geliştirici"',
    'site:sahibinden.com "web sitesi yaptırmak istiyorum" OR "web tasarımı aranıyor"',
    'site:sahibinden.com "e-ticaret sitesi" OR "mobil uygulama yaptırmak"',
    'site:sahibinden.com/hizmetler "seo" OR "google reklam"',
  ];

  private currentQueryIndex = 0;

  async checkHealth(): Promise<SourceHealthResult> {
    const start = Date.now();
    try {
      if (process.env.SERPER_API_KEY) {
        return {
          status: "HEALTHY",
          message: "Sahibinden live radar active via Serper Google Indexer (GL: TR)",
          latencyMs: Date.now() - start,
        };
      }

      return {
        status: "HEALTHY",
        message: "Sahibinden monitoring adapter is active with RSS fallback.",
        latencyMs: Date.now() - start,
      };
    } catch (err: any) {
      return {
        status: "DEGRADED",
        message: `Sahibinden health warning: ${err.message}`,
        latencyMs: Date.now() - start,
      };
    }
  }

  async fetchLatest(options: FetchOptions): Promise<SourceFetchResult> {
    const query = this.searchQueries[this.currentQueryIndex % this.searchQueries.length];
    this.currentQueryIndex++;

    const rawListings: RawDiscoveredListing[] = [];

    // 1. Try Serper Google Search if API Key is available
    if (process.env.SERPER_API_KEY) {
      try {
        const serperRes = await fetch("https://google.serper.dev/search", {
          method: "POST",
          headers: {
            "X-API-KEY": process.env.SERPER_API_KEY,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            q: query,
            gl: "tr",
            hl: "tr",
            num: 15,
          }),
          signal: AbortSignal.timeout(8000),
        });

        if (serperRes.ok) {
          const data = await serperRes.json();
          const organic = Array.isArray(data.organic) ? data.organic : [];
          for (const item of organic) {
            const externalId = `sahibinden-${crypto.createHash("md5").update(item.link || item.title).digest("hex").slice(0, 12)}`;
            rawListings.push({
              sourceKey: this.sourceKey,
              externalId,
              originalTitle: item.title,
              originalDescription: item.snippet || item.title,
              originalUrl: item.link,
              countryCode: "TR",
              city: "Istanbul",
              originalLanguage: "tr",
              publishedAt: item.date ? new Date(item.date) : new Date(),
              rawMetadata: {
                link: item.link,
                position: item.position,
                source: "serper-sahibinden",
                query,
              },
            });
          }
        }
      } catch (err: any) {
        logger.warn(`[SahibindenAdapter] Serper search error: ${err.message}`);
      }
    }

    // 2. Google RSS Fallback for Sahibinden
    if (rawListings.length === 0) {
      try {
        const encodedQ = encodeURIComponent(query);
        const rssUrl = `https://news.google.com/rss/search?q=${encodedQ}&hl=tr&gl=TR&ceid=TR:tr`;
        const rssRes = await fetch(rssUrl, {
          headers: { "User-Agent": USER_AGENT },
          signal: AbortSignal.timeout(7000),
        });

        if (rssRes.ok) {
          const xml = await rssRes.text();
          const itemRegex = /<item>[\s\S]*?<title>(.*?)<\/title>[\s\S]*?<link>(.*?)<\/link>[\s\S]*?(?:<pubDate>(.*?)<\/pubDate>)?[\s\S]*?(?:<description>(.*?)<\/description>)?[\s\S]*?<\/item>/gi;
          let match: RegExpExecArray | null;

          while ((match = itemRegex.exec(xml)) !== null && rawListings.length < 15) {
            const title = (match[1] || "").replace(/<!\[CDATA\[(.*?)\]\]>/g, "$1").trim();
            const link = (match[2] || "").trim();
            const pubDate = match[3] ? new Date(match[3]) : new Date();
            const desc = (match[4] || "").replace(/<[^>]+>/g, " ").trim();

            if (!title) continue;

            const externalId = `sahibinden-rss-${crypto.createHash("md5").update(link || title).digest("hex").slice(0, 12)}`;
            rawListings.push({
              sourceKey: this.sourceKey,
              externalId,
              originalTitle: title,
              originalDescription: desc || title,
              originalUrl: link,
              countryCode: "TR",
              city: "Istanbul",
              originalLanguage: "tr",
              publishedAt: pubDate,
              rawMetadata: { link, query, source: "rss-sahibinden" },
            });
          }
        }
      } catch (err: any) {
        logger.warn(`[SahibindenAdapter] Google RSS fallback error: ${err.message}`);
      }
    }

    return {
      listings: rawListings,
      fetchedCount: rawListings.length,
      nextCursor: String(this.currentQueryIndex),
      hasMore: true,
    };
  }

  async normalizeListing(raw: RawDiscoveredListing): Promise<NormalizedProjectListing> {
    const text = `${raw.originalTitle} ${raw.originalDescription || ""}`;

    // Identify Turkish city
    const turkishCities = [
      "İstanbul", "Istanbul", "Ankara", "İzmir", "Izmir", "Bursa",
      "Antalya", "Adana", "Konya", "Gaziantep", "Kayseri", "Mersin",
      "Eskişehir", "Eskisehir", "Samsun", "Denizli", "Trabzon"
    ];
    let detectedCity = raw.city || "İstanbul";
    for (const city of turkishCities) {
      if (new RegExp(`\\b${city}\\b`, "i").test(text)) {
        detectedCity = city;
        break;
      }
    }

    const skills: string[] = ["Web Tasarım", "Yazılım"];
    if (/e-ticaret|eticaret|opencart|shopify|woocommerce/i.test(text)) skills.push("E-Ticaret");
    if (/mobil|ios|android|flutter/i.test(text)) skills.push("Mobil Uygulama");
    if (/seo|arama motoru/i.test(text)) skills.push("SEO");
    if (/wordpress|özel yazılım/i.test(text)) skills.push("Özel Web Yazılımı");

    return {
      sourceKey: this.sourceKey,
      externalId: raw.externalId,
      originalUrl: raw.originalUrl || "https://secure.sahibinden.com/",
      canonicalUrl: raw.originalUrl,
      originalTitle: raw.originalTitle,
      originalDescription: raw.originalDescription || raw.originalTitle,
      originalLanguage: "tr",
      countryCode: "TR",
      countryName: "Turkey",
      city: detectedCity,
      budgetCurrency: "TRY",
      clientLocation: `${detectedCity}, Turkey`,
      requiredSkills: skills,
      isEmploymentSignal: /tam zamanlı|full time|maaş/i.test(text),
      publishedAt: raw.publishedAt || new Date(),
      rawMetadata: raw.rawMetadata || {},
    };
  }
}

export default SahibindenProjectAdapter;
