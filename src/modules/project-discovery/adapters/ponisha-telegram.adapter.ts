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

export class PonishaTelegramAdapter extends BaseProjectAdapter {
  sourceKey = "ponisha-telegram";
  sourceName = "پونیشا ایران (پروژه‌های طراحی وب، برنامه‌نویسی و دورکاری)";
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
    termsNotes: "Monitors public project broadcast feed of Ponisha Iran via public Telegram web viewer.",
  };

  async checkHealth(): Promise<SourceHealthResult> {
    const start = Date.now();
    try {
      const res = await fetch("https://t.me/s/ponisha_ir", {
        headers: { "User-Agent": USER_AGENT },
        signal: AbortSignal.timeout(6000),
      });

      if (!res.ok) {
        return {
          status: "DEGRADED",
          message: `Ponisha Telegram returned HTTP ${res.status}`,
          latencyMs: Date.now() - start,
        };
      }
      return {
        status: "HEALTHY",
        message: "Ponisha Telegram feed operational",
        latencyMs: Date.now() - start,
      };
    } catch (err: any) {
      return {
        status: "DEGRADED",
        message: `Ponisha check failed: ${err.message}`,
        latencyMs: Date.now() - start,
      };
    }
  }

  async fetchLatest(options: FetchOptions): Promise<SourceFetchResult> {
    const allListings: RawDiscoveredListing[] = [];
    const limit = options.limit || 20;

    try {
      const res = await fetch("https://t.me/s/ponisha_ir", {
        headers: { "User-Agent": USER_AGENT },
        signal: AbortSignal.timeout(8000),
      });

      if (!res.ok) {
        return {
          fetchedCount: 0,
          listings: [],
          hasMore: false,
        };
      }

      const html = await res.text();
      const messageBlocks = html.match(/<div class="tgme_widget_message_wrap[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/gi) || [];

      for (const block of messageBlocks) {
        const textMatch = /<div class="tgme_widget_message_text[^>]*>([\s\S]*?)<\/div>/i.exec(block);
        const linkMatch = /href="(https:\/\/t\.me\/ponisha_ir\/\d+)"/i.exec(block);
        const timeMatch = /<time datetime="([^"]+)"/i.exec(block);

        if (!textMatch || !linkMatch) continue;

        const rawText = textMatch[1].replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, " ").trim();
        const msgUrl = linkMatch[1];
        const externalId = msgUrl.split("/").pop() || "";
        const publishedAt = timeMatch ? new Date(timeMatch[1]) : new Date();

        // Extract title: usually after 🔴 or first line
        const lines = rawText.split("\n").map((l) => l.trim()).filter((l) => l.length > 0);
        let title = lines[0] || "پروژه جدید پونیشا";
        if (title.includes("🔴")) {
          const parts = title.split("🔴");
          title = parts[parts.length - 1].trim();
        } else if (lines.length > 1 && lines[0] === "🔴") {
          title = lines[1].trim();
        }

        // Extract budget (e.g., بودجه: 4,000,000 تا 5,000,000 تومان)
        const budgetMatch = /بودجه:\s*([^\n#]+)/i.exec(rawText);
        const budgetRaw = budgetMatch ? budgetMatch[1].trim() : undefined;

        allListings.push({
          sourceKey: this.sourceKey,
          externalId,
          originalUrl: msgUrl,
          canonicalUrl: msgUrl,
          originalTitle: this.sanitizeText(title),
          originalDescription: this.sanitizeText(rawText),
          originalLanguage: "fa",
          countryCode: "IR",
          clientRaw: {
            platform: "Ponisha Iran",
            channel: "@ponisha_ir",
            budgetRaw,
          },
          publishedAt,
          rawMetadata: {
            msgUrl,
            budgetRaw,
          },
        });

        if (allListings.length >= limit) break;
      }
    } catch (err: any) {
      logger.error(`[PonishaAdapter] Fetch error: ${err.message}`);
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
    if (/وردپرس|wordpress/.test(textCombined)) techList.push("WordPress");
    if (/طراحی سایت|طراحی وب|web design/.test(textCombined)) techList.push("Web Design");
    if (/سئو|seo/.test(textCombined)) techList.push("SEO");
    if (/ری‌اکت|react|next\.?js|نکست/.test(textCombined)) techList.push("React/Next.js");
    if (/نود|node\.?js|پایتون|python|django|لاراول|laravel|php/.test(textCombined)) techList.push("Backend");
    if (/اپلیکیشن|flutter|فلاتر|اندروید|android|ios/.test(textCombined)) techList.push("Mobile App");
    if (/ui|ux|طراحی رابط/.test(textCombined)) techList.push("UI/UX");

    if (techList.length === 0) {
      techList.push("خدمات وب و فناوری اطلاعات");
    }

    // Parse Iranian Toman budget if available
    let budgetMin: number | undefined;
    let budgetMax: number | undefined;
    const budgetRaw = raw.clientRaw?.budgetRaw || "";
    if (budgetRaw) {
      const nums = budgetRaw.replace(/,/g, "").match(/\d+/g);
      if (nums && nums.length >= 2) {
        budgetMin = parseInt(nums[0], 10);
        budgetMax = parseInt(nums[1], 10);
      } else if (nums && nums.length === 1) {
        budgetMax = parseInt(nums[0], 10);
      }
    }

    return {
      sourceKey: this.sourceKey,
      externalId: raw.externalId,
      originalUrl: raw.originalUrl,
      canonicalUrl: raw.canonicalUrl || raw.originalUrl,
      originalTitle: title,
      originalDescription: description,
      originalLanguage: "fa",
      countryCode: "IR",
      countryName: "ایران",
      budgetType: budgetRaw ? "FIXED" : "NOT_DISCLOSED",
      budgetMin,
      budgetMax,
      budgetCurrency: "IRR",
      clientDisplayName: "کارفرمای پونیشا",
      clientVerified: true,
      publishedAt: raw.publishedAt || new Date(),
      requiredSkills: techList,
      isEmploymentSignal: false,
      rawMetadata: raw.rawMetadata || {},
    };
  }
}
export default PonishaTelegramAdapter;
