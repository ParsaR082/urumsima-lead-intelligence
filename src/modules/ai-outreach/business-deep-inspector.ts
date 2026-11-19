import prisma from "@/lib/db/prisma";
import logger from "@/lib/logger";
import { detectBusinessNiche, BusinessNicheInfo } from "./niche-personalization";
import { GoogleGenAI } from "@google/genai";
import { getGeminiModel, isGeminiConfigured } from "@/modules/ai-scoring/gemini-service";

export interface DeepBusinessInspectionResult {
  opportunityId: string;
  businessName: string;
  city?: string | null;
  countryCode?: string | null;
  countryName?: string | null;

  // Instagram Footprint
  hasInstagram: boolean;
  instagramUrl?: string | null;
  instagramHandle?: string | null;
  instagramBio?: string | null;
  instagramSnippetSummary?: string | null;
  recentPostsEvidence: string[];

  // Website Footprint
  hasWebsite: boolean;
  websiteUrl?: string | null;
  websiteSnippetSummary?: string | null;

  // Synthesized AI Analysis
  businessOverview: string;
  observedProducts: string[];
  salesModelObserved: string;
  criticalDigitalNeeds: string[];
  admirationPoints: string[];
  tailoredPrototypeProposal: string;
  inspectionConfidence: number;
}

export class BusinessDeepInspector {
  /**
   * Deeply inspect a business lead before messaging:
   * 1. Searches/Discovers Instagram page if not already known
   * 2. Extracts bio, recent post captions, product offerings, and sales channels
   * 3. Checks website if available
   * 4. Conducts an AI-driven digital needs analysis to pinpoint exact pain points
   */
  async inspectBusiness(opportunityId: string): Promise<DeepBusinessInspectionResult> {
    const opp = await prisma.opportunity.findUnique({
      where: { id: opportunityId },
      include: {
        businessLead: true,
        contacts: true,
      },
    });

    if (!opp) {
      throw new Error(`Opportunity with ID "${opportunityId}" not found for inspection`);
    }

    const b = opp.businessLead;
    const businessName = opp.title;
    const city = opp.city || "";
    const countryCode = opp.countryCode || "IR";
    const countryName = opp.countryName || "";

    logger.info(
      `[DeepInspector] 🔍 Initiating comprehensive business & Instagram inspection for "${businessName}" (${city}, ${countryCode})...`
    );

    let instagramUrl = b?.instagramUrl || opp.contacts.find((c) => c.type === "INSTAGRAM")?.value || null;
    let websiteUrl = b?.officialWebsiteUrl || null;

    const rawInstagramEvidence: string[] = [];
    let instagramBio = "";
    let instagramSnippetSummary = "";

    // -------------------------------------------------------------
    // Step 1: Discover Instagram Profile if not present
    // -------------------------------------------------------------
    if (!instagramUrl && process.env.SERPER_API_KEY) {
      try {
        const query = `site:instagram.com "${businessName}" ${city ? `"${city}"` : ""}`.trim();
        const searchRes = await fetch("https://google.serper.dev/search", {
          method: "POST",
          headers: {
            "X-API-KEY": process.env.SERPER_API_KEY,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            q: query,
            gl: countryCode.toLowerCase() === "ir" ? "ae" : countryCode.toLowerCase(),
            num: 4,
          }),
          signal: AbortSignal.timeout(6000),
        });

        if (searchRes.ok) {
          const sData = await searchRes.json();
          const items = sData.organic || [];

          for (const item of items) {
            const link = item.link || "";
            // Look for profile link: instagram.com/<handle> (not search, explore, p/, reels/)
            const match = link.match(/instagram\.com\/([a-zA-Z0-9_.-]+)\/?$/i);
            if (match) {
              const handle = match[1].toLowerCase();
              if (!["explore", "reels", "stories", "p", "reel", "tv", "direct", "accounts"].includes(handle)) {
                instagramUrl = `https://www.instagram.com/${handle}/`;
                logger.info(`[DeepInspector] 🎯 Discovered Instagram profile for "${businessName}": ${instagramUrl}`);

                // Persist discovered Instagram URL in DB
                if (b?.id) {
                  await prisma.businessLeadDetails.update({
                    where: { id: b.id },
                    data: { instagramUrl },
                  });
                }
                break;
              }
            }
          }
        }
      } catch (err: any) {
        logger.warn(`[DeepInspector] Instagram discovery search failed: ${err.message}`);
      }
    }

    // -------------------------------------------------------------
    // Step 2: Deep Crawl & Profile Extraction from Instagram
    // -------------------------------------------------------------
    let instagramHandle: string | null = null;
    if (instagramUrl) {
      const handleMatch = instagramUrl.match(/instagram\.com\/([a-zA-Z0-9_.-]+)/i);
      if (handleMatch) {
        instagramHandle = handleMatch[1].replace(/[^a-zA-Z0-9_.-]/g, "");
      }
    }

    if (instagramHandle && process.env.SERPER_API_KEY) {
      try {
        const profileQuery = `site:instagram.com/${instagramHandle} OR "${instagramHandle}" site:instagram.com`;
        const profileRes = await fetch("https://google.serper.dev/search", {
          method: "POST",
          headers: {
            "X-API-KEY": process.env.SERPER_API_KEY,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            q: profileQuery,
            gl: countryCode.toLowerCase() === "ir" ? "ae" : countryCode.toLowerCase(),
            num: 6,
          }),
          signal: AbortSignal.timeout(6000),
        });

        if (profileRes.ok) {
          const pData = await profileRes.json();
          const pItems = pData.organic || [];

          for (const item of pItems) {
            const title = item.title || "";
            const snip = item.snippet || "";
            if (!instagramBio && item.link?.includes(`instagram.com/${instagramHandle}`)) {
              instagramBio = snip;
            }
            if (snip) {
              rawInstagramEvidence.push(`[Post/Profile: ${title}]: ${snip}`);
            }
          }

          if (rawInstagramEvidence.length > 0) {
            instagramSnippetSummary = rawInstagramEvidence.slice(0, 4).join("\n");
            logger.info(
              `[DeepInspector] Successfully extracted ${rawInstagramEvidence.length} indexed posts/bio snippets for @${instagramHandle}`
            );
          }
        }
      } catch (pErr: any) {
        logger.warn(`[DeepInspector] Error gathering Instagram posts for @${instagramHandle}: ${pErr.message}`);
      }
    }

    // -------------------------------------------------------------
    // Step 3: Check Website Metadata (if present)
    // -------------------------------------------------------------
    let websiteSnippetSummary = "";
    if (websiteUrl && websiteUrl.startsWith("http")) {
      try {
        const webRes = await fetch(websiteUrl, {
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)",
          },
          signal: AbortSignal.timeout(4500),
        });
        if (webRes.ok) {
          const html = await webRes.text();
          const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
          const metaDescMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i);
          const h1Match = html.match(/<h1[^>]*>([^<]+)<\/h1>/i);

          const parts = [
            titleMatch ? `Title: ${titleMatch[1].trim()}` : "",
            metaDescMatch ? `Description: ${metaDescMatch[1].trim()}` : "",
            h1Match ? `H1: ${h1Match[1].trim()}` : "",
          ].filter(Boolean);

          websiteSnippetSummary = parts.join(" | ");
        }
      } catch {
        websiteSnippetSummary = "Website inaccessible or timed out";
      }
    }

    // -------------------------------------------------------------
    // Step 4: AI Analysis & Specific Needs Diagnosis
    // -------------------------------------------------------------
    const categoryLabels = Array.isArray(b?.categoryLabels)
      ? (b.categoryLabels as string[])
      : typeof b?.categoryLabels === "string"
      ? JSON.parse(b.categoryLabels || "[]")
      : [];

    const nicheInfo: BusinessNicheInfo = detectBusinessNiche({
      title: businessName,
      industryKey: b?.industryKey,
      businessType: b?.businessType,
      categoryLabels,
      summary: opp.summary,
    });

    const hasInstagram = Boolean(instagramUrl);
    const hasWebsite = Boolean(websiteUrl && websiteUrl.length > 3);

    const systemPrompt = `You are the Lead Digital Strategist and Business Diagnostics Specialist at UrumSima Technologies.
Your job is to thoroughly inspect a real business based on its Instagram page, web presence, and business context, and formulate a deep operational needs diagnosis.

You must identify:
1. Exactly what products or services they provide (concrete, specific items, e.g., types of shoes, dishes, treatments, garments, furniture).
2. Their sales/ordering model (e.g. manual order taking in Instagram Direct / WhatsApp, walk-in only, no online catalog, no size/color filtering, no automated checkout).
3. Critical digital pain points & needs:
   - Why relying solely on Instagram DMs / WhatsApp hurts them (e.g., lost orders during off-hours, tedious manual size/price inquiries, risk of fake transfer receipts, inventory sync issues).
   - The urgent need for a custom, lightning-fast digital catalog / web application.
4. Specific, authentic admiration points: Real compliments praising their actual models, craftsmanship, presentation, or taste.
5. The exact free interactive prototype solution our team can build for them.

OUTPUT FORMAT: Strict JSON matching this schema:
{
  "businessOverview": "Concise 1-2 sentence description of the business and its specialties",
  "observedProducts": ["specific item 1", "specific item 2", "specific item 3"],
  "salesModelObserved": "How they currently sell and interact with customers",
  "criticalDigitalNeeds": [
    "Pain point 1 (e.g. tedious manual DM ordering)",
    "Pain point 2 (e.g. lack of 24/7 searchable catalog with filters)",
    "Pain point 3 (e.g. vulnerability to fake receipts or absence of web credibility)"
  ],
  "admirationPoints": [
    "Specific sincere compliment praising their real products/craftsmanship"
  ],
  "tailoredPrototypeProposal": "Description of the free interactive prototype tailored to solve their needs and highlight their products"
}`;

    const userPrompt = `TARGET BUSINESS DOSSIER:
- Business Name: ${businessName}
- Archetype: ${nicheInfo.niche} (${nicheInfo.productFocus})
- Sector / Industry: ${b?.businessType || b?.industryKey || "Commercial"}
- Location: ${city}, ${countryName}
- Instagram URL: ${instagramUrl || "Not detected"}
- Instagram Handle: ${instagramHandle ? `@${instagramHandle}` : "None"}
- Instagram Bio: ${instagramBio || "No bio extracted"}
- Instagram Evidence / Posts:
${instagramSnippetSummary || "No public posts indexed"}
- Website URL: ${websiteUrl || "No website"}
- Website Metadata: ${websiteSnippetSummary || "None"}
- Existing Context / Summary: ${opp.summary || "No prior summary"}

Diagnose their business, list concrete observed products, identify exact digital bottlenecks (especially with Instagram DM sales vs. dedicated web store), and prepare authentic admiration points.`;

    let aiResult: any = null;

    // 1. OpenRouter (Llama 3.3 70B)
    if (process.env.OPENROUTER_API_KEY) {
      try {
        const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "meta-llama/llama-3.3-70b-instruct",
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userPrompt },
            ],
            response_format: { type: "json_object" },
            temperature: 0.35,
          }),
          signal: AbortSignal.timeout(15000),
        });
        if (res.ok) {
          const data = await res.json();
          const content = data.choices?.[0]?.message?.content?.trim();
          if (content) aiResult = JSON.parse(content);
        }
      } catch (err: any) {
        logger.warn(`[DeepInspector] OpenRouter analysis failed: ${err.message}. Trying Groq...`);
      }
    }

    // 2. Groq (GPT-OSS 120B)
    if (!aiResult && process.env.GROQ_API_KEY) {
      try {
        const gRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "openai/gpt-oss-120b",
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userPrompt },
            ],
            response_format: { type: "json_object" },
            temperature: 0.35,
          }),
          signal: AbortSignal.timeout(12000),
        });
        if (gRes.ok) {
          const gData = await gRes.json();
          const content = gData.choices?.[0]?.message?.content?.trim();
          if (content) aiResult = JSON.parse(content);
        }
      } catch (gErr: any) {
        logger.warn(`[DeepInspector] Groq analysis failed: ${gErr.message}. Trying Gemini...`);
      }
    }

    // 3. Gemini Fallback
    if (!aiResult && isGeminiConfigured()) {
      try {
        const ai = new GoogleGenAI();
        const model = getGeminiModel();
        const gRes = await ai.models.generateContent({
          model,
          contents: `${systemPrompt}\n\n${userPrompt}`,
          config: {
            responseMimeType: "application/json",
            temperature: 0.35,
          },
        });
        const text = gRes.text?.trim();
        if (text) aiResult = JSON.parse(text);
      } catch (geminiErr: any) {
        logger.warn(`[DeepInspector] Gemini analysis failed: ${geminiErr.message}`);
      }
    }

    // 4. Deterministic synthesis if AI APIs were unreachable
    if (!aiResult) {
      const fallbackProducts = nicheInfo.productFocus.split(/[,(]/)[0].trim();
      aiResult = {
        businessOverview: `${businessName} فعال در زمینه ${nicheInfo.productFocus} در ${city || countryName}`,
        observedProducts: [fallbackProducts, "مجموعه محصولات و خدمات اختصاصی"],
        salesModelObserved: hasInstagram
          ? "ثبت سفارشات عمدتاً از طریق دایرکت اینستاگرام و واتساپ و مراجعات حضوری"
          : "فعالیت بدون وب‌سایت کاتالوگ آنلاین متمرکز",
        criticalDigitalNeeds: [
          "اتلاف وقت و تاخیر در پاسخگویی دستی به استعلام قیمت و موجودی در دایرکت و پیام‌رسان‌ها",
          "فقدان وب‌سایت اختصاصی با قابلیت فیلتر دسته‌بندی و نمایش ۲۴ ساعته کاتالوگ",
          "عدم اتصال به درگاه پرداخت آنلاین و ثبت سفارش خودکار بدون نیاز به ادمین",
        ],
        admirationPoints: [
          nicheInfo.praise.fa || "کیفیت بالا، تنوع مدل‌ها و توجه به سلیقه مشتریان در مجموعه شما تحسین‌برانگیز است.",
        ],
        tailoredPrototypeProposal:
          nicheInfo.prototype.fa ||
          "یک وب‌سایت کاتالوگ و فروشگاهی مدرن، پرسرعت و موبایل-محور با اتصال مستقیم به واتساپ",
      };
    }

    const inspection: DeepBusinessInspectionResult = {
      opportunityId,
      businessName,
      city,
      countryCode,
      countryName,
      hasInstagram,
      instagramUrl,
      instagramHandle,
      instagramBio: instagramBio || null,
      instagramSnippetSummary: instagramSnippetSummary || null,
      recentPostsEvidence: rawInstagramEvidence,
      hasWebsite,
      websiteUrl,
      websiteSnippetSummary: websiteSnippetSummary || null,
      businessOverview: aiResult.businessOverview || `${businessName} in ${city}`,
      observedProducts: Array.isArray(aiResult.observedProducts) ? aiResult.observedProducts : [nicheInfo.productFocus],
      salesModelObserved: aiResult.salesModelObserved || "Direct orders via messaging",
      criticalDigitalNeeds: Array.isArray(aiResult.criticalDigitalNeeds) ? aiResult.criticalDigitalNeeds : [],
      admirationPoints: Array.isArray(aiResult.admirationPoints) ? aiResult.admirationPoints : [],
      tailoredPrototypeProposal: aiResult.tailoredPrototypeProposal || nicheInfo.prototype.fa,
      inspectionConfidence: hasInstagram && rawInstagramEvidence.length > 0 ? 95 : hasInstagram ? 80 : 65,
    };

    // Record inspection activity in database
    try {
      await prisma.activity.create({
        data: {
          opportunityId,
          type: "DEEP_BUSINESS_INSPECTION_COMPLETED",
          description: `بررسی عمیق کسب‌وکار و اینستاگرام توسط هوش مصنوعی تکمیل شد (اینستاگرام: ${
            instagramHandle ? `@${instagramHandle}` : "یافت نشد"
          }).`,
          metadata: {
            hasInstagram,
            instagramUrl,
            instagramHandle,
            observedProducts: inspection.observedProducts,
            criticalDigitalNeeds: inspection.criticalDigitalNeeds,
            confidence: inspection.inspectionConfidence,
          },
        },
      });
    } catch {
      // Non-critical
    }

    logger.info(
      `[DeepInspector] ✔ Deep inspection finalized for "${businessName}". Confidence: ${inspection.inspectionConfidence}%`
    );

    return inspection;
  }
}

export const businessDeepInspector = new BusinessDeepInspector();
export default businessDeepInspector;

