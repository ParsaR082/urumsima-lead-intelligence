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

export class DivarProjectAdapter extends BaseProjectAdapter {
  sourceKey = "divar-projects";
  sourceName = "دیوار ایران (آگهی‌های طراحی سایت، سئو و پروژه‌های نرم‌افزاری)";
  category: SourceCategory = "CLASSIFIED";
  capabilities: SourceCapabilities = {
    hasPagination: false,
    hasTimestamps: true,
    supportsIncremental: true,
    accessMethod: "API",
    countryCoverage: ["IR"],
    supportedLanguages: ["fa"],
    rateLimitRpm: 30,
    recommendedPollIntervalSeconds: 180,
    requiresAuth: false,
    termsNotes: "Uses Divar public postlist search API for web design and IT service listings in Iran.",
  };

  private searchQueries = [
    "نیازمند طراح سایت",
    "نیازمند برنامه نویس",
    "سفارش طراحی سایت",
    "طراح سایت نیازمندیم",
    "برنامه نویس نیازمندیم",
    "استخدام برنامه نویس",
    "استخدام طراح سایت",
    "نیاز به سایت",
    "سفارش اپلیکیشن",
    "پروژه برنامه نویسی",
  ];
  private cityCodes = [
    { id: "1", name: "تهران" },
    { id: "2", name: "مشهد" },
    { id: "3", name: "اصفهان" },
    { id: "4", name: "تبریز" },
    { id: "5", name: "شیراز" },
  ];

  /**
   * Filter out freelancers/agencies promoting their own services
   * We only want actual clients/buyers seeking web designers or developers.
   */
  private isSelfPromotion(title: string, desc: string): boolean {
    const text = `${title} ${desc}`.toLowerCase();

    // 1. Definite seller / freelancer markers (always reject)
    const sellerPatterns = [
      /هستم(\s|$|[.،!])/i,
      /براتون/i,
      /انجام\s*میدم/i,
      /انجام\s*می\s*دهم/i,
      /طراحی\s*می\s*کنم/i,
      /ارائه\s*دهنده/i,
      /تیم\s*(فنی\s*)?ما/i,
      /انجام\s*(کلیه|انواع)?\s*پروژه/i,
      /طراحی\s*(انواع)?\s*سایت\s*(های)?/i,
      /طراحی\s*سایت\s*(با\s*کمترین\s*قیمت|ارزان|اقساطی|فوری)/i,
      /تخفیف\s*ویژه/i,
      /مشاوره\s*رایگان/i,
      /قبول\s*سفارش/i,
      /با\s*\d+\s*سال\s*سابقه/i,
      /هاست\s*و\s*دامنه\s*رایگان/i,
      /پشتیبانی\s*رایگان/i,
      /پکیج\s*طراحی/i,
      /قیمت\s*مناسب\s*طراحی/i,
      /آماده\s*همکاری/i,
      /رزومه\s*قوی/i,
    ];

    if (sellerPatterns.some((pattern) => pattern.test(text))) {
      return true;
    }

    // 2. Mandatory buyer intent requirement:
    // If the ad doesn't contain explicit client/buyer hiring markers, reject it!
    const buyerPatterns = [
      /نیازمند/i,
      /استخدام/i,
      /جذب/i,
      /دعوت\s*به\s*همکاری/i,
      /دنبال\s*(یک\s*)?(برنامه\s*نویس|طراح)/i,
      /نیاز\s*داریم/i,
      /پروژه\s*داریم/i,
      /کارفرما/i,
      /سفارش\s*دهنده/i,
      /پروژه\s*ای\s*دارم/i,
      /نیاز\s*به\s*(یک\s*)?(سایت|اپلیکیشن|برنامه\s*نویس|طراح|هم\s*تیمی|نفر)/i,
      /به\s*یک\s*(نفر|طراح|برنامه\s*نویس|هم\s*تیمی)/i,
    ];

    const hasBuyerSign = buyerPatterns.some((pattern) => pattern.test(text));
    if (!hasBuyerSign) {
      return true; // Not an explicit buyer request
    }

    return false;
  }

  async checkHealth(): Promise<SourceHealthResult> {
    const start = Date.now();
    try {
      const res = await fetch("https://api.divar.ir/v8/postlist/w/search", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": COMPLIANT_UA,
        },
        body: JSON.stringify({
          city_ids: ["1"],
          search_data: { query: "طراحی سایت" },
        }),
        signal: AbortSignal.timeout(6000),
      });

      if (!res.ok) {
        return {
          status: "DEGRADED",
          message: `Divar API returned HTTP ${res.status}`,
          latencyMs: Date.now() - start,
        };
      }

      return {
        status: "HEALTHY",
        message: "Divar public search operational",
        latencyMs: Date.now() - start,
      };
    } catch (err: any) {
      return {
        status: "DEGRADED",
        message: `Divar check failed: ${err.message}`,
        latencyMs: Date.now() - start,
      };
    }
  }

  async fetchLatest(options: FetchOptions): Promise<SourceFetchResult> {
    const allListings: RawDiscoveredListing[] = [];
    const seenTokens = new Set<string>();

    for (const city of this.cityCodes) {
      for (const query of this.searchQueries) {
        try {
          const res = await fetch("https://api.divar.ir/v8/postlist/w/search", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "User-Agent": COMPLIANT_UA,
            },
            body: JSON.stringify({
              city_ids: [city.id],
              search_data: { query },
            }),
            signal: AbortSignal.timeout(8000),
          });

          if (!res.ok) continue;

          const data = await res.json();
          const widgets: any[] = data.list_widgets || [];

          for (const w of widgets) {
            const token = w.data?.action?.payload?.token || w.data?.token;
            if (!token || seenTokens.has(token)) continue;
            seenTokens.add(token);

            const title = w.data?.title || w.data?.action?.payload?.web_info?.title || "";
            if (!title) continue;

            const fullUrl = `https://divar.ir/v/${token}`;
            const topDesc = w.data?.top_description_text || "";
            const midDesc = w.data?.middle_description_text || "";
            const bottomDesc = w.data?.bottom_description_text || "";
            const basicDesc = [title, topDesc, midDesc, bottomDesc].filter(Boolean).join(" - ");

            // Drop self-promotion ads (freelancers/agencies advertising their services)
            if (this.isSelfPromotion(title, basicDesc)) {
              continue;
            }

            allListings.push({
              sourceKey: this.sourceKey,
              externalId: `divar-${token}`,
              originalUrl: fullUrl,
              canonicalUrl: fullUrl,
              originalTitle: this.sanitizeText(title),
              originalDescription: this.sanitizeText(basicDesc),
              originalLanguage: "fa",
              countryCode: "IR",
              city: city.name,
              publishedAt: new Date(),
              rawMetadata: {
                token,
                city: city.name,
                cityId: city.id,
                searchQuery: query,
                district: w.data?.action?.payload?.web_info?.district_persian,
              },
            });

            if (allListings.length >= (options.limit || 50)) break;
          }
        } catch (err: any) {
          logger.warn(`[DivarAdapter] Search error for ${city.name} - ${query}: ${err.message}`);
        }

        if (allListings.length >= (options.limit || 50)) break;
      }
      if (allListings.length >= (options.limit || 50)) break;
    }

    // Enrich top listings with full details and direct phone/contact text if available
    const enrichedListings: RawDiscoveredListing[] = [];
    const enrichLimit = Math.min(allListings.length, 15);

    for (let i = 0; i < allListings.length; i++) {
      const listing = allListings[i];
      if (i < enrichLimit && listing.rawMetadata?.token) {
        try {
          const detailRes = await fetch(`https://api.divar.ir/v8/posts-v2/web/${listing.rawMetadata.token}`, {
            headers: { "User-Agent": COMPLIANT_UA },
            signal: AbortSignal.timeout(5000),
          });

          if (detailRes.ok) {
            const detailData = await detailRes.json();
            const schemaDesc = detailData.seo?.post_seo_schema?.description;
            let fullText = schemaDesc || "";

            if (!fullText && Array.isArray(detailData.sections)) {
              for (const s of detailData.sections) {
                if (s.section_name === "DESCRIPTION" && Array.isArray(s.widgets)) {
                  for (const dw of s.widgets) {
                    if (dw.widget_type === "DESCRIPTION_ROW" && dw.data?.text) {
                      fullText += dw.data.text + "\n";
                    }
                  }
                }
              }
            }

            if (fullText) {
              listing.originalDescription = this.sanitizeText(`${listing.originalTitle}\n\n${fullText}`);
              if (this.isSelfPromotion(listing.originalTitle, fullText)) {
                continue; // drop if full text reveals it's a seller
              }
            }
          }
        } catch {
          // ignore detail error, keep basicDesc
        }
      }
      enrichedListings.push(listing);
    }

    return {
      listings: enrichedListings,
      hasMore: false,
      fetchedCount: enrichedListings.length,
    };
  }

  async normalizeListing(raw: RawDiscoveredListing): Promise<NormalizedProjectListing> {
    const text = `${raw.originalTitle} ${raw.originalDescription || ""}`.toLowerCase();
    const skills: string[] = [];

    if (/طراحی سایت|وبسایت|وب‌سایت|سایت|frontend|فرانت/i.test(text)) skills.push("طراحی وب‌سایت");
    if (/وردپرس|wordpress|ووکامرس|woocommerce/i.test(text)) skills.push("وردپرس و فروشگاه اینترنتی");
    if (/سئو|seo|بهینه‌سازی/i.test(text)) skills.push("سئو و بهینه‌سازی موتور جستجو");
    if (/برنامه‌نویسی|برنامه نویسی|نرم‌افزار|سامانه|پرتال/i.test(text)) skills.push("توسعه نرم‌افزار و سامانه وب");
    if (/ری‌اکت|react|next\.js|نکست|vue/i.test(text)) skills.push("Next.js و React");
    if (/پایتون|python|جنگو|django/i.test(text)) skills.push("Python و Django");
    if (/php|لاراول|laravel/i.test(text)) skills.push("PHP و Laravel");
    if (/ui\/ux|فیگما|figma|رابط کاربری/i.test(text)) skills.push("طراحی UI/UX");

    if (skills.length === 0) {
      skills.push("خدمات وب و فناوری اطلاعات");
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
      city: raw.city || "تهران",
      publishedAt: raw.publishedAt || new Date(),
      requiredSkills: skills,
      budgetType: "NOT_DISCLOSED",
      budgetCurrency: "IRR",
      isEmploymentSignal: false,
      rawMetadata: raw.rawMetadata || {},
    };
  }
}
export default DivarProjectAdapter;
