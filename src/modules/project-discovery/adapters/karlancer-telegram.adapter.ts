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

export class KarlancerTelegramAdapter extends BaseProjectAdapter {
  sourceKey = "karlancer-telegram";
  sourceName = "کارلنسر ایران (پروژه‌های فریلنسری و دورکاری زنده)";
  category: SourceCategory = "FREELANCE";
  capabilities: SourceCapabilities = {
    hasPagination: false,
    hasTimestamps: true,
    supportsIncremental: true,
    accessMethod: "SCRAPE_PUBLIC",
    countryCoverage: ["IR"],
    supportedLanguages: ["fa"],
    rateLimitRpm: 20,
    recommendedPollIntervalSeconds: 120,
    requiresAuth: false,
    termsNotes: "Monitors Karlancer official public telegram broadcast for new remote projects.",
  };

  private channelUrl = "https://t.me/s/karlancer_projects";

  async checkHealth(): Promise<SourceHealthResult> {
    const start = Date.now();
    try {
      const res = await fetch(this.channelUrl, {
        headers: { "User-Agent": COMPLIANT_UA },
        signal: AbortSignal.timeout(6000),
      });

      if (!res.ok) {
        return {
          status: "DEGRADED",
          message: `Telegram feed returned HTTP ${res.status}`,
          latencyMs: Date.now() - start,
        };
      }

      return {
        status: "HEALTHY",
        message: "Karlancer public feed operational",
        latencyMs: Date.now() - start,
      };
    } catch (err: any) {
      return {
        status: "DEGRADED",
        message: `Telegram check failed: ${err.message}`,
        latencyMs: Date.now() - start,
      };
    }
  }

  async fetchLatest(options: FetchOptions): Promise<SourceFetchResult> {
    const allListings: RawDiscoveredListing[] = [];

    try {
      const res = await fetch(this.channelUrl, {
        headers: { "User-Agent": COMPLIANT_UA },
        signal: AbortSignal.timeout(8000),
      });

      if (!res.ok) {
        throw new Error(`Telegram channel HTTP ${res.status}`);
      }

      const html = await res.text();
      // Match individual messages
      const msgBlockRegex = /<div class="tgme_widget_message\b[^"]*"[^>]*data-post="([^"]+)"[\s\S]*?<div class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/gi;
      let match: RegExpExecArray | null;

      while ((match = msgBlockRegex.exec(html)) !== null) {
        const postHandle = match[1]; // e.g. "karlancer_projects/12345"
        const rawContent = match[2];

        // Clean HTML tags and line breaks
        const text = rawContent.replace(/<br\s*[\/]?>/gi, "\n").replace(/<[^>]+>/g, "").trim();

        // Extract title
        let title = "";
        const titleMatch = text.match(/(?:عنوان پروژه|عنوان):\s*\n*([^\n]+)/i);
        if (titleMatch) {
          title = titleMatch[1].trim();
        } else {
          // fallback to first line
          title = text.split("\n")[0]?.trim() || "";
        }

        if (!title || title.length < 5) continue;

        // Extract budget
        let budgetRaw: string | undefined;
        const budgetMatch = text.match(/(?:قیمت پیشنهادی|بودجه|قیمت):\s*\n*([^\n]+)/i);
        if (budgetMatch) {
          budgetRaw = budgetMatch[1].trim();
        }

        // Extract project link
        let projectUrl = `https://t.me/${postHandle}`;
        const urlMatch = rawContent.match(/href="(https:\/\/(?:www\.)?karlancer\.com\/projects\/[^"]+)"/i);
        if (urlMatch) {
          projectUrl = urlMatch[1];
        }

        const externalId = postHandle.replace("/", "-");

        allListings.push({
          sourceKey: this.sourceKey,
          externalId,
          originalUrl: projectUrl,
          canonicalUrl: projectUrl,
          originalTitle: this.sanitizeText(title),
          originalDescription: this.sanitizeText(text),
          originalLanguage: "fa",
          countryCode: "IR",
          publishedAt: new Date(),
          budgetRaw,
          rawMetadata: {
            postHandle,
            source: "karlancer-telegram",
          },
        });
      }
    } catch (err: any) {
      logger.warn(`[KarlancerAdapter] Failed fetching channel: ${err.message}`);
    }

    return {
      listings: allListings.reverse(), // newest first
      hasMore: false,
      fetchedCount: allListings.length,
    };
  }

  async normalizeListing(raw: RawDiscoveredListing): Promise<NormalizedProjectListing> {
    const text = `${raw.originalTitle} ${raw.originalDescription || ""}`.toLowerCase();
    const skills: string[] = [];

    if (/سایت|وبسایت|وب|فرانت|front|react|vue|next/i.test(text)) skills.push("طراحی وب و فرانت‌اند");
    if (/وردپرس|wordpress|ووکامرس/i.test(text)) skills.push("وردپرس");
    if (/سئو|seo/i.test(text)) skills.push("سئو");
    if (/بک‌اند|backend|php|laravel|node|پایتون|python|django/i.test(text)) skills.push("بک‌اند و توسعه وب");
    if (/اپلیکیشن|موبایل|فلاتر|flutter|اندروید|ios/i.test(text)) skills.push("اپلیکیشن موبایل");
    if (/ui\/ux|فیگما|رابط کاربری/i.test(text)) skills.push("طراحی UI/UX");

    if (skills.length === 0) {
      skills.push("فریلنسری و دورکاری آنلاین");
    }

    return {
      sourceKey: this.sourceKey,
      externalId: raw.externalId,
      originalUrl: raw.originalUrl,
      canonicalUrl: raw.canonicalUrl || raw.originalUrl,
      originalTitle: raw.originalTitle,
      originalDescription: raw.originalDescription,
      originalLanguage: "fa",
      countryCode: "IR",
      countryName: "ایران",
      publishedAt: raw.publishedAt || new Date(),
      requiredSkills: skills,
      budgetType: raw.budgetRaw ? "FIXED" : "NOT_DISCLOSED",
      budgetCurrency: "IRR",
      isEmploymentSignal: false,
      rawMetadata: raw.rawMetadata || {},
    };
  }
}
export default KarlancerTelegramAdapter;
