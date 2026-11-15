import { GoogleGenAI } from "@google/genai";
import {
  ProjectClassificationResult,
  RawDiscoveredListing,
  NormalizedProjectListing,
  OpportunityIntent,
  ServiceCategory,
} from "../domain/types";
import { ProjectClassificationResultSchema } from "../schemas/listing.schema";
import { isGeminiConfigured, getGeminiModel, SUPPORTED_GEMINI_MODELS } from "@/modules/ai-scoring/gemini-service";
import logger from "@/lib/logger";

export class ProjectIntelligenceClassifier {
  /**
   * Classify a project listing with Gemini AI, or safely fallback to deterministic heuristics
   */
  async classify(
    raw: RawDiscoveredListing,
    normalized: NormalizedProjectListing
  ): Promise<ProjectClassificationResult> {
    if (isGeminiConfigured()) {
      try {
        const aiResult = await this.classifyWithGemini(raw, normalized);
        if (aiResult) return aiResult;
      } catch (err: any) {
        logger.warn(`[Classifier] Gemini classification failed, using heuristic fallback: ${err.message}`);
      }
    }

    return this.classifyWithHeuristics(raw, normalized);
  }

  private async classifyWithGemini(
    raw: RawDiscoveredListing,
    normalized: NormalizedProjectListing
  ): Promise<ProjectClassificationResult | null> {
    const ai = new GoogleGenAI();
    const model = getGeminiModel();

    const prompt = `You are an expert software agency technical evaluator.
Analyze this discovered project/job listing from ${raw.sourceKey}.
Your goal is to determine if this is an outsourced project/freelance demand for a digital agency (websites, apps, custom software, UI/UX, e-commerce, automation), or permanent in-house employment, or general discussion.

Listing Data:
- Source: ${raw.sourceKey}
- Title: ${raw.originalTitle}
- Description: ${(raw.originalDescription || "").slice(0, 2000)}
- Budget: ${raw.budgetRaw || "Not specified"}
- Client: ${raw.clientRaw?.clientName || raw.clientRaw?.companyName || "Unknown"}
- Country: ${raw.countryCode || "GLOBAL"}
- City: ${raw.city || "Unknown"}

Respond with STRICT JSON adhering to this schema:
{
  "intent": "DIRECT_FREELANCE_PROJECT" | "BUSINESS_SERVICE_REQUEST" | "DEVELOPER_RECOMMENDATION_REQUEST" | "QUOTATION_REQUEST" | "REQUEST_FOR_PROPOSALS" | "PUBLIC_TENDER" | "CONTRACT_OPPORTUNITY" | "PERMANENT_EMPLOYMENT_VACANCY" | "GENERAL_DISCUSSION" | "IRRELEVANT",
  "isQualifiedProject": boolean,
  "isPermanentEmployment": boolean,
  "serviceCategories": string[],
  "technologies": string[],
  "titleFa": "Exact concise Persian title of the project",
  "summaryFa": "2-3 sentence executive Persian summary describing what the client needs and any budget/deadline details",
  "urgency": "LOW" | "NORMAL" | "HIGH" | "URGENT",
  "confidenceScore": number between 0.0 and 1.0,
  "intentScore": number between 0 and 100,
  "reasoning": "Reason for classification"
}`;

    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        temperature: 0.2,
      },
    });

    const text = response.text?.trim();
    if (!text) return null;

    const parsed = JSON.parse(text);
    const validated = ProjectClassificationResultSchema.safeParse(parsed);
    if (!validated.success) {
      logger.warn("[Classifier] Gemini JSON did not validate schema", { errors: validated.error.errors });
      return null;
    }

    return validated.data as ProjectClassificationResult;
  }

  /**
   * Deterministic multilingual heuristic engine (Works offline, zero cost, 100% reliable)
   */
  classifyWithHeuristics(
    raw: RawDiscoveredListing,
    normalized: NormalizedProjectListing
  ): ProjectClassificationResult {
    const text = `${raw.originalTitle} ${raw.originalDescription || ""}`.toLowerCase();

    // 1. Detect language
    const hasFa = /[\u0600-\u06FF]/.test(text);
    const hasDe = /[äöüß]/.test(text) || /\b(wir suchen|für unser|webseite|entwicklung)\b/i.test(text);
    const hasFr = /[éèêàùç]/.test(text) || /\b(développement|projet|création|site web)\b/i.test(text);

    // 2. Detect Permanent Employment vs Freelance Contract vs Self-Promotion
    // Self-promotion detection: developers advertising themselves, not clients hiring!
    const selfPromotionRegex = /\b(\[for hire\]|for hire|hire me|i am a developer|i'm a developer|i am available|offering my services|check my portfolio|looking for work|looking for a job|ready for hire)\b/i;
    const isSelfPromotion = selfPromotionRegex.test(raw.originalTitle) || (selfPromotionRegex.test(text) && !/\b(we are hiring|we're hiring|looking for developer|need developer|seeking agency)\b/i.test(text));

    // Use word boundaries so that "intern" does NOT match "internet", "international", etc.
    const employmentRegex = /\b(full-time|full time|vollzeit|cdi|permanent position|401k|health insurance|annual salary|in-house role|pension plan|paid vacation|internship|intern|interns|praktikum|werkstudent|trainee|apprenticeship)\b/i;
    const isEmployment = employmentRegex.test(text) || normalized.isEmploymentSignal;
    const isDiscussion = /(\bhow to\b|\bquestion\b|\bdiscussion\b|\bportfolio review\b|\bwhat do you think\b|\blooking for advice\b)/i.test(text);

    // Physical errand / non-digital task detection (e.g. on Freelancer or classifieds)
    const isPhysicalOrNonDigital =
      /\b(document verification visit|visit location|in-person visit|visit amsterdam|physical visit|courier|pickup|pick up|delivery driver|mystery shopper|physical inspection|hardware repair|cleaner|plumber|handyman)\b/i.test(
        text
      ) && !/\b(website|software|web app|coding|code|developer|frontend|backend|ui\/ux|api|react|wordpress)\b/i.test(text);

    // 3. Detect Intent
    let intent: OpportunityIntent = "CONTRACT_OPPORTUNITY";
    if (isSelfPromotion) {
      intent = "SELF_PROMOTION";
    } else if (isPhysicalOrNonDigital) {
      intent = "IRRELEVANT";
    } else if (raw.sourceKey.includes("ted") || text.includes("tender") || text.includes("ausschreibung") || text.includes("procurement")) {
      intent = "PUBLIC_TENDER";
    } else if (isEmployment) {
      intent = "PERMANENT_EMPLOYMENT_VACANCY";
    } else if (isDiscussion) {
      intent = "GENERAL_DISCUSSION";
    } else if (/\b(agency|digital agency|software agency|web agency|dev shop|looking for an agency|seeking agency)\b/i.test(text)) {
      intent = "AGENCY_SERVICE_REQUEST";
    } else if (text.includes("rfp") || text.includes("request for proposal")) {
      intent = "REQUEST_FOR_PROPOSALS";
    } else if (text.includes("recommend") || text.includes("who can recommend")) {
      intent = "DEVELOPER_RECOMMENDATION_REQUEST";
    } else if (text.includes("quote") || text.includes("kostenvoranschlag") || text.includes("price estimate")) {
      intent = "QUOTATION_REQUEST";
    } else if (normalized.budgetType === "HOURLY" || /\b(per hour|\/hr|\/hour|hourly rate|hourly project)\b/i.test(text)) {
      intent = "HOURLY_CONTRACT";
    } else if (normalized.budgetType === "FIXED" || /\b(fixed price|fixed budget|project budget|flat fee)\b/i.test(text)) {
      intent = "FIXED_PRICE_PROJECT";
    } else if (text.includes("looking for developer") || text.includes("need a website") || text.includes("brauche website") || hasFa && text.includes("نیاز به")) {
      intent = "DIRECT_FREELANCE_PROJECT";
    } else {
      intent = "CONTRACT_OPPORTUNITY";
    }

    const isQualifiedProject = !isEmployment && !isDiscussion && !isSelfPromotion && !isPhysicalOrNonDigital;

    // 4. Detect Services
    const serviceCategories: ServiceCategory[] = [];
    if (/e-commerce|shop|online-shop|shopify|woocommerce|magento|فروشگاه/i.test(text)) {
      serviceCategories.push("ECOMMERCE_DEVELOPMENT");
    }
    if (/redesign|re-design|überarbeitung|refactor|revamp|redesigning|بازطراحی/i.test(text)) {
      serviceCategories.push("WEBSITE_REDESIGN");
    }
    if (/mobile app|ios|android|react native|flutter|اپلیکیشن/i.test(text)) {
      serviceCategories.push("CROSS_PLATFORM_MOBILE");
    }
    if (/saas|web app|platform|portal|داشبورد|سامانه/i.test(text)) {
      serviceCategories.push("SAAS_DEVELOPMENT", "WEB_APPLICATION");
    }
    if (/ui\/ux|design|figma|wireframe|طراحی/i.test(text)) {
      serviceCategories.push("UI_UX_DESIGN");
    }
    if (/(\bseo\b|search engine optimization|suchmaschinenoptimierung|backlinks|keyword research)/i.test(text)) {
      serviceCategories.push("SEO_OPTIMIZATION");
    }
    if (/backend|api|database|microservice|پایگاه داده/i.test(text)) {
      serviceCategories.push("BACKEND_API");
    }
    if (/wordpress|wp|elementor|وردپرس/i.test(text)) {
      serviceCategories.push("WORDPRESS_SHOPIFY");
    }
    if (serviceCategories.length === 0) {
      if (/website|webseite|web site|site web|portal|سایت|وبسایت/i.test(text)) {
        serviceCategories.push("CORPORATE_WEBSITE");
      } else if (/software|app|application|platform|system|code|entwickler|developer|program/i.test(text)) {
        serviceCategories.push("CUSTOM_SOFTWARE");
      }
    }

    // 5. Detect Technologies
    const techSet = new Set<string>();
    const techPatterns: [RegExp, string][] = [
      [/\b(react|react\.js)\b/i, "React"],
      [/\b(next\.js|nextjs)\b/i, "Next.js"],
      [/\b(vue|vue\.js|nuxt)\b/i, "Vue.js"],
      [/\b(node|node\.js)\b/i, "Node.js"],
      [/\b(typescript|ts)\b/i, "TypeScript"],
      [/\b(python|django|fastapi)\b/i, "Python"],
      [/\b(php|laravel)\b/i, "PHP/Laravel"],
      [/\b(wordpress|woocommerce)\b/i, "WordPress"],
      [/\b(shopify)\b/i, "Shopify"],
      [/\b(flutter)\b/i, "Flutter"],
      [/\b(react native)\b/i, "React Native"],
      [/\b(postgresql|postgres|mysql|mongodb)\b/i, "Database"],
      [/\b(tailwind|tailwindcss)\b/i, "Tailwind CSS"],
      [/\b(figma)\b/i, "Figma"],
    ];

    for (const [pattern, tech] of techPatterns) {
      if (pattern.test(text)) techSet.add(tech);
    }

    // 6. Generate Persian Title and Summary
    let titleFa = raw.originalTitle;
    if (hasFa) {
      titleFa = raw.originalTitle;
    } else {
      const mainService = serviceCategories[0] || "CUSTOM_SOFTWARE";
      const serviceFaMap: Record<string, string> = {
        ECOMMERCE_DEVELOPMENT: "طراحی و توسعه فروشگاه اینترنتی",
        WEBSITE_REDESIGN: "بازطراحی و ارتقای وبسایت",
        CROSS_PLATFORM_MOBILE: "توسعه اپلیکیشن موبایل",
        SAAS_DEVELOPMENT: "پیاده‌سازی پلتفرم و سامانه ابری (SaaS)",
        WEB_APPLICATION: "توسعه وب‌اپلیکیشن اختصاصی",
        UI_UX_DESIGN: "طراحی رابط و تجربه کاربری (UI/UX)",
        WORDPRESS_SHOPIFY: "راه‌اندازی سایت وردپرس / شاپیفای",
        SEO_OPTIMIZATION: "خدمات سئو و بهینه‌سازی موتور جستجو",
        BACKEND_API: "توسعه بک‌اند و وب‌سرویس API",
        CORPORATE_WEBSITE: "طراحی وبسایت شرکتی",
        CUSTOM_SOFTWARE: "توسعه نرم‌افزار و سیستم اختصاصی",
      };
      titleFa = `${serviceFaMap[mainService] || "پروژه نرم‌افزاری"}: ${raw.originalTitle.slice(0, 70)}`;
    }

    const budgetSnippet = raw.budgetRaw ? ` (بودجه: ${raw.budgetRaw})` : "";
    const clientSnippet = raw.clientRaw?.companyName || raw.clientRaw?.clientName ? ` توسط ${raw.clientRaw?.companyName || raw.clientRaw?.clientName}` : "";
    const summaryFa = `درخواست پروژه جدید در پلتفرم ${raw.sourceKey}${clientSnippet}${budgetSnippet}. خدمات موردنیاز: ${serviceCategories.join(", ")}.`;

    // 7. Calculate Urgency
    let urgency: "LOW" | "NORMAL" | "HIGH" | "URGENT" = "NORMAL";
    if (text.includes("urgent") || text.includes("asap") || text.includes("immediately") || text.includes("فوری")) {
      urgency = "URGENT";
    }

    return {
      intent,
      isQualifiedProject,
      isPermanentEmployment: isEmployment,
      serviceCategories,
      technologies: Array.from(techSet),
      titleFa,
      summaryFa,
      urgency,
      confidenceScore: hasFa ? 0.95 : 0.85,
      intentScore: isQualifiedProject ? 85 : 35,
      reasoning: `Classified via heuristic intent engine based on source ${raw.sourceKey} and keyword pattern matches.`,
    };
  }
}

export const projectIntelligenceClassifier = new ProjectIntelligenceClassifier();
export default projectIntelligenceClassifier;
