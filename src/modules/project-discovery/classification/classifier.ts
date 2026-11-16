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
    // 1. Run deterministic heuristic engine first to enforce negative domain filters and employment elimination
    const heuristicResult = this.classifyWithHeuristics(raw, normalized);

    // If deterministic engine rejected as irrelevant, self-promotion, employment, or non-digital errand,
    // strictly enforce suppression (prevent LLM false positives on video editing, translation, errands, etc.)
    if (
      heuristicResult.intent === "IRRELEVANT" ||
      heuristicResult.intent === "SELF_PROMOTION" ||
      heuristicResult.intent === "INSUFFICIENT_INFORMATION" ||
      heuristicResult.intent === "PERMANENT_EMPLOYMENT_VACANCY" ||
      heuristicResult.isPermanentEmployment ||
      !heuristicResult.isQualifiedProject
    ) {
      return heuristicResult;
    }

    // 2. For confirmed digital core candidates, enrich Persian titles/summaries with AI (Gemini -> Groq -> Cohere -> OpenRouter)
    let aiResult: ProjectClassificationResult | null = null;

    // A. Primary: Gemini AI
    if (isGeminiConfigured()) {
      try {
        aiResult = await this.classifyWithGemini(raw, normalized);
      } catch (err: any) {
        logger.warn(`[Classifier] Gemini classification failed, trying AI fallbacks: ${err.message}`);
      }
    }

    // B. Secondary Fallback: Groq (Ultra-fast qwen/qwen3.8-27b)
    if (!aiResult && process.env.GROQ_API_KEY) {
      try {
        aiResult = await this.classifyWithGroq(raw, normalized);
        if (aiResult) logger.info(`[Classifier] Successfully enriched with Groq AI`);
      } catch (err: any) {
        logger.warn(`[Classifier] Groq classification failed: ${err.message}. Trying Cohere...`);
      }
    }

    // C. Tertiary Fallback: Cohere (command-r-plus-08-2024)
    if (!aiResult && process.env.COHERE_API_KEY) {
      try {
        aiResult = await this.classifyWithCohere(raw, normalized);
        if (aiResult) logger.info(`[Classifier] Successfully enriched with Cohere AI`);
      } catch (err: any) {
        logger.warn(`[Classifier] Cohere classification failed: ${err.message}. Trying OpenRouter...`);
      }
    }

    // D. Quaternary Fallback: OpenRouter
    if (!aiResult && process.env.OPENROUTER_API_KEY) {
      try {
        aiResult = await this.classifyWithOpenRouter(raw, normalized);
        if (aiResult) logger.info(`[Classifier] Successfully enriched with OpenRouter AI`);
      } catch (err: any) {
        logger.warn(`[Classifier] OpenRouter classification failed: ${err.message}`);
      }
    }

    if (aiResult) {
      // Safety guard: ensure AI cannot override employment or non-qualified project status
      if (aiResult.isPermanentEmployment || aiResult.intent === "PERMANENT_EMPLOYMENT_VACANCY") {
        aiResult.isQualifiedProject = false;
      }
      return aiResult;
    }

    return heuristicResult;
  }

  private buildPrompt(raw: RawDiscoveredListing, normalized: NormalizedProjectListing): string {
    return `You are an expert software agency technical evaluator.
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
  }

  private normalizeAndValidateAiOutput(parsed: any): ProjectClassificationResult | null {
    if (!parsed || typeof parsed !== "object") return null;

    // Normalize urgency enum variations
    if (parsed.urgency === "MEDIUM" || !["LOW", "NORMAL", "HIGH", "URGENT"].includes(parsed.urgency)) {
      parsed.urgency = "NORMAL";
    }

    // Ensure numeric scores
    if (typeof parsed.confidenceScore !== "number") {
      parsed.confidenceScore = parseFloat(parsed.confidenceScore) || 0.8;
    }
    if (typeof parsed.intentScore !== "number") {
      parsed.intentScore = parseInt(parsed.intentScore, 10) || 75;
    }

    // Ensure array structures
    if (!Array.isArray(parsed.serviceCategories)) {
      parsed.serviceCategories = parsed.serviceCategories ? [String(parsed.serviceCategories)] : ["CUSTOM_SOFTWARE"];
    }
    if (!Array.isArray(parsed.technologies)) {
      parsed.technologies = parsed.technologies ? [String(parsed.technologies)] : [];
    }

    const validated = ProjectClassificationResultSchema.safeParse(parsed);
    if (!validated.success) {
      logger.warn("[Classifier] AI output did not validate schema", { errors: validated.error.errors });
      return null;
    }

    return validated.data as ProjectClassificationResult;
  }

  private async classifyWithGroq(
    raw: RawDiscoveredListing,
    normalized: NormalizedProjectListing
  ): Promise<ProjectClassificationResult | null> {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) return null;

    const prompt = this.buildPrompt(raw, normalized);
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "qwen/qwen3.8-27b",
        messages: [
          { role: "system", content: "You are an expert software agency technical evaluator. You output STRICT JSON only." },
          { role: "user", content: prompt },
        ],
        response_format: { type: "json_object" },
        temperature: 0.1,
      }),
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) throw new Error(`Groq HTTP ${res.status}`);
    const data = await res.json();
    const content = data.choices?.[0]?.message?.content?.trim();
    if (!content) return null;

    const parsed = JSON.parse(content);
    return this.normalizeAndValidateAiOutput(parsed);
  }

  private async classifyWithCohere(
    raw: RawDiscoveredListing,
    normalized: NormalizedProjectListing
  ): Promise<ProjectClassificationResult | null> {
    const apiKey = process.env.COHERE_API_KEY;
    if (!apiKey) return null;

    const prompt = this.buildPrompt(raw, normalized);
    const res = await fetch("https://api.cohere.com/v2/chat", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "command-r-plus-08-2024",
        response_format: { type: "json_object" },
        messages: [{ role: "user", content: prompt }],
      }),
      signal: AbortSignal.timeout(12000),
    });

    if (!res.ok) throw new Error(`Cohere HTTP ${res.status}`);
    const data = await res.json();
    const content = data.message?.content?.[0]?.text?.trim();
    if (!content) return null;

    const parsed = JSON.parse(content);
    return this.normalizeAndValidateAiOutput(parsed);
  }

  private async classifyWithOpenRouter(
    raw: RawDiscoveredListing,
    normalized: NormalizedProjectListing
  ): Promise<ProjectClassificationResult | null> {
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) return null;

    const prompt = this.buildPrompt(raw, normalized);
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "meta-llama/llama-3.1-8b-instruct:free",
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: "You output JSON only." },
          { role: "user", content: prompt },
        ],
        temperature: 0.1,
      }),
      signal: AbortSignal.timeout(12000),
    });

    if (!res.ok) throw new Error(`OpenRouter HTTP ${res.status}`);
    const data = await res.json();
    const content = data.choices?.[0]?.message?.content?.trim();
    if (!content) return null;

    const parsed = JSON.parse(content);
    return this.normalizeAndValidateAiOutput(parsed);
  }

  private async classifyWithGemini(
    raw: RawDiscoveredListing,
    normalized: NormalizedProjectListing
  ): Promise<ProjectClassificationResult | null> {
    const ai = new GoogleGenAI();
    const model = getGeminiModel();

    const prompt = this.buildPrompt(raw, normalized);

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
    return this.normalizeAndValidateAiOutput(parsed);
  }

  /**
   * Deterministic multilingual heuristic engine (Works offline, zero cost, 100% reliable)
   * Remediated in Phase 4.4: Enforces negative domain filtering, positive digital competency gating,
   * contractor talent network disambiguation, micro-budget detection, and 3-dimensional Taxonomy V2 output.
   */
  classifyWithHeuristics(
    raw: RawDiscoveredListing,
    normalized: NormalizedProjectListing
  ): ProjectClassificationResult {
    const title = (raw.originalTitle || "").toLowerCase().trim();
    const desc = (raw.originalDescription || "").toLowerCase().trim();
    const text = `${title} ${desc}`.trim();

    // 1. Detect language
    const hasFa = /[\u0600-\u06FF]/.test(text);
    const hasDe = /[äöüß]/.test(text) || /\b(wir suchen|für unser|webseite|entwicklung|ausschreibung|festanstellung)\b/i.test(text);
    const hasFr = /[éèêàùç]/.test(text) || /\b(développement|projet|création|site web|offre d'emploi)\b/i.test(text);

    // 2. Insufficient Information Check
    if (text.length < 15 || (!raw.originalTitle && text.length < 30)) {
      return {
        intent: "INSUFFICIENT_INFORMATION",
        isQualifiedProject: false,
        isPermanentEmployment: false,
        serviceCategories: [],
        technologies: [],
        titleFa: raw.originalTitle || "آگهی با اطلاعات ناکافی",
        summaryFa: "اطلاعات ارائه‌شده برای تحلیل فنی و دسته‌بندی پروژه ناکافی است.",
        urgency: "LOW",
        confidenceScore: 0.95,
        intentScore: 0,
        reasoning: "Rule [v2.1-employment-remediation/INSUFFICIENT_INFO]: Text is under minimum character threshold (<30 chars) or missing critical title/scope.",
        relevance: "INSUFFICIENT_INFORMATION",
        clientIntent: "UNKNOWN",
        commercialActionability: "INSUFFICIENT_DETAILS",
        ruleVersion: "v2.1-employment-remediation",
      };
    }

    // 3. Positive Digital Core Services Recognition (Multilingual: EN, DE, FR, FA)
    const hasWebDev =
      /\b(website|web design|web development|webseite|webseiten|homepage|landing page|redesign|re-design|wordpress|shopify|woocommerce|frontend|front-end|html\/css|tailwind|webflow|elementor|drupal|web-entwicklung|webentwicklung|webdesign|site web|création de site)\b/i.test(text) ||
      /[\u0600-\u06FF]/.test(text) && /(وبسایت|وب‌سایت|سایت|طراحی سایت|ساخت سایت|طراحی وب|فروشگاه اینترنتی|وردپرس|ووکامرس|فرانت|فرانت‌اند|ری‌اکت|نکست|پورتال|پشتیبانی سایت)/.test(text);

    const hasMobileApp =
      /\b(mobile app|ios app|android app|react native|flutter|swift|kotlin|mobile application|mobile development|app development|app developer|application mobile|appli mobile)\b/i.test(text) ||
      /[\u0600-\u06FF]/.test(text) && /(اپلیکیشن|برنامه موبایل|توسعه اپلیکیشن|فلاتر|ری‌اکت نیتیو|اندروید)/.test(text);

    const hasSoftwareSaas =
      /\b(software|custom software|saas|web app|web application|platform|dashboard|crm|erp|portal|portale|portals|serviceportal|serviceportals|backend|api|database|microservice|python|node\.js|typescript|laravel|php|golang|django|fastapi|softwareentwicklung|it-dienstleistung|it-dienstleistungen|logiciel|plateforme)\b/i.test(text) ||
      /[\u0600-\u06FF]/.test(text) && /(سامانه|نرم‌افزار|پرتال|بک‌اند|دیتابیس|پایگاه داده|برنامه‌نویس|برنامه‌نویسی|توسعه‌دهنده|لاراول|پایتون|جنگو|اسکریپت)/.test(text);

    const hasUiUx =
      /\b(ui\/ux|user interface|user experience|figma|wireframe|prototype design|product designer|screendesign|ui-design|ux-design)\b/i.test(text) ||
      /[\u0600-\u06FF]/.test(text) && /(رابط کاربری|تجربه کاربری|طراحی رابط|فیگما)/.test(text);

    const hasSeo =
      /\b(seo|search engine optimization|suchmaschinenoptimierung|backlinks|technical seo|core web vitals|site speed optimization)\b/i.test(text) ||
      /[\u0600-\u06FF]/.test(text) && /(سئو|بهینه‌سازی سایت|بهینه‌سازی موتور جستجو|رتبه گوگل|لینک‌سازی)/.test(text);

    const isDigitalCore = hasWebDev || hasMobileApp || hasSoftwareSaas || hasUiUx || hasSeo;

    // 4. Negative Non-Digital Errand / Service Patterns (Suppression of Freelancer/Classified False Positives)
    const isTranslation = /\b(translation|translate|translator|übersetzung|übersetzen|traduction|subtitles|proofread|proofreading|proof reader)\b/i.test(title) || (/\b(translate this|english to german|german to english|translate from|translation of)\b/i.test(text) && !isDigitalCore);
    const isTranscriptionVoice = /\b(voiceover|voice over|audio transcription|transcribe audio|podcast edit|video voiceover|voice actor|audio record)\b/i.test(title);
    const isVideoEditing =
      /\b(video editor|youtube editor|video editing|video creation|reels editor|tiktok editor|video cut|animator|after effects|video production|premiere pro|davinci|motion graphics editor|video edit)\b/i.test(title) ||
      (/\b(edit my video|youtube video|cinematic video|social media video editor|video editing needed)\b/i.test(text) && !isDigitalCore);
    const isDocFormatting =
      /\b(pdf to word|word to pdf|format text|docs formatter|text formatting|format word document|convert pdf|retype document|document formatting|google docs text formatter)\b/i.test(title);
    const isArchitectureCad =
      /\b(architectural|elevation drafting|floor plan|autocad|revit|bim modeling|3d rendering interior|civil engineer|structural engineering|drafting)\b/i.test(title);
    const isEngineeringCircuit =
      /\b(multisim|circuit simulation|matlab|pcb design|electrical engineer|mechanical engineer|cad design)\b/i.test(title);
    const isWritingOrContent =
      /\b(copywriter|content writer|freelance writer|blog writer|article writer|book marketing|book social media|ghostwriter|ghostwriting|creative writing)\b/i.test(title) && !isDigitalCore;
    const isOnsiteOrPhysical =
      /\b(onsite|on-site|in-person|in person|hybrid role|office based|relocation)\b/i.test(title) ||
      (/\b(must be located in|onsite required|in-person only|physical presence)\b/i.test(text) && !/\b(100% remote|fully remote|remote friendly|remote ok)\b/i.test(text));
    const isDataEntryTyping = /\b(data entry|copy paste|copy-paste|typing|type written|pdf to excel|virtual assistant|web research assistant|excel data entry)\b/i.test(title) || (/\b(copy paste data|enter data into excel|manual typing)\b/i.test(text) && !isDigitalCore);
    const isPhysicalTask = /\b(document verification visit|visit location|in-person visit|visit amsterdam|physical visit|courier|pickup|pick up|delivery driver|mystery shopper|physical inspection|hardware repair|cleaner|plumber|handyman|car repaint|paint car|mechanic)\b/i.test(text) && !isDigitalCore;
    const isAcademicHomework = /\b(homework|essay writing|math tutor|physics tutor|solve equation|assignment help|thesis writing|academic research)\b/i.test(text) && !isDigitalCore;
    const isCustomerSupportOrAdmin =
      /\b(customer service|customer support|call center|helpdesk|client support|kundendienst|kundenservice|order processing|inbound calls|outbound calls|billing support|support representative|support agent)\b/i.test(title);
    const isSpamOrTest =
      /\b(wiwokdeyok|test project|asdfgh|qwerty|testing testing|sample project do not bid|test do not bid|do not bid)\b/i.test(title);
    const isCrowdTestingOrQA =
      /\b(testers wanted|qa testers wanted|app tester|game tester|test my app|testers needed|beta tester)\b/i.test(title) && !/\b(automation engineer|qa engineer|sdet)\b/i.test(title);
    const isTelemarketingOrSales =
      /\b(cold calling|telemarketing|telecalling|lead generation|commission only|commission-based sales|appointment setter|phone sales|sales partners wanted|saas sales|sales representative|account executive|sales closer|closer needed|sales agent|sales rep|bdr|sdr)\b/i.test(title) ||
      (/\b(commission only|commission-based sales|cold calling|telecalling|telemarketing|sales closer|appointment setter)\b/i.test(text) && !/\b(build|develop|code|redesign|frontend|backend|api)\b/i.test(title));
    const isMicroTesting = /\b(closed testing|closed testers|download app and rate|review app on store|testers needed|install and test)\b/i.test(text) && /\b(20 testers|14 days|small review)\b/i.test(text);

    const isNonDigitalIrrelevant =
      isTranslation ||
      isTranscriptionVoice ||
      isVideoEditing ||
      isDocFormatting ||
      isArchitectureCad ||
      isEngineeringCircuit ||
      isWritingOrContent ||
      isOnsiteOrPhysical ||
      isCustomerSupportOrAdmin ||
      isSpamOrTest ||
      isCrowdTestingOrQA ||
      isDataEntryTyping ||
      isPhysicalTask ||
      isAcademicHomework ||
      isTelemarketingOrSales ||
      isMicroTesting;

    if (isNonDigitalIrrelevant) {
      let nonDigitalReason = "Non-digital errand or service outside software agency offerings";
      if (isTranslation) nonDigitalReason = "Language translation/proofreading task";
      else if (isTranscriptionVoice) nonDigitalReason = "Voiceover or audio transcription task";
      else if (isVideoEditing) nonDigitalReason = "Video editing or multimedia production (outside web/mobile core)";
      else if (isDocFormatting) nonDigitalReason = "Document conversion or text formatting errand";
      else if (isArchitectureCad) nonDigitalReason = "Architectural CAD or drafting task";
      else if (isEngineeringCircuit) nonDigitalReason = "Hardware or circuit simulation engineering";
      else if (isWritingOrContent) nonDigitalReason = "Content writing or non-technical copywriting";
      else if (isOnsiteOrPhysical) nonDigitalReason = "Requires physical on-site presence (not remote-feasible)";
      else if (isCustomerSupportOrAdmin) nonDigitalReason = "Customer support, call center, or administrative service";
      else if (isDataEntryTyping) nonDigitalReason = "Manual data entry or virtual assistant typing";
      else if (isPhysicalTask) nonDigitalReason = "Physical on-site errand, courier, or trade inspection";
      else if (isAcademicHomework) nonDigitalReason = "Academic student homework or tutoring";
      else if (isTelemarketingOrSales) nonDigitalReason = "Commission-only sales or telemarketing";
      else if (isMicroTesting) nonDigitalReason = "Crowdsourced device testing or app-store review microtask";

      return {
        intent: "IRRELEVANT",
        isQualifiedProject: false,
        isPermanentEmployment: false,
        serviceCategories: [],
        technologies: [],
        titleFa: raw.originalTitle,
        summaryFa: `این آگهی خارج از حوزه خدمات فنی آژانس نرم‌افزاری است (${nonDigitalReason}).`,
        urgency: "LOW",
        confidenceScore: 0.95,
        intentScore: 10,
        reasoning: `Rule [v2.1-employment-remediation/NON_DIGITAL_SUPPRESSION]: ${nonDigitalReason}.`,
        relevance: "IRRELEVANT",
        clientIntent: "UNKNOWN",
        commercialActionability: "INDIVIDUAL_ONLY",
        ruleVersion: "v2.1-employment-remediation",
      };
    }

    // 5. Developer Self-Promotion Check
    const selfPromotionRegex = /\b(\[for hire\]|for hire|hire me|i am a developer|i'm a developer|i am available|offering my services|check my portfolio|looking for work|looking for a job|ready for hire)\b/i;
    const isSelfPromotion = selfPromotionRegex.test(title) || (selfPromotionRegex.test(text) && !/\b(we are hiring|we're hiring|looking for developer|need developer|seeking agency)\b/i.test(text));

    if (isSelfPromotion) {
      return {
        intent: "SELF_PROMOTION",
        isQualifiedProject: false,
        isPermanentEmployment: false,
        serviceCategories: [],
        technologies: [],
        titleFa: raw.originalTitle,
        summaryFa: "این پست یک آگهی معرفی رزومه/خدمات توسط برنامه‌نویس است و درخواست استخدام پروژه از سوی کارفرما نیست.",
        urgency: "LOW",
        confidenceScore: 0.95,
        intentScore: 15,
        reasoning: "Rule [v2.1-employment-remediation/SELF_PROMOTION]: Developer advertising individual services rather than client purchasing project.",
        relevance: "IRRELEVANT",
        clientIntent: "SELF_PROMOTION",
        commercialActionability: "INDIVIDUAL_ONLY",
        ruleVersion: "v2.1-employment-remediation",
      };
    }

    // 6. Public Procurement Tender Check
    const isPublicTender = raw.sourceKey.includes("ted") || /\b(public tender|ausschreibung|procurement notice|open procedure|contract notice)\b/i.test(text);
    if (isPublicTender) {
      return {
        intent: "PUBLIC_TENDER",
        isQualifiedProject: false, // Infeasible for inbound cold agency outreach due to statutory barriers
        isPermanentEmployment: false,
        serviceCategories: isDigitalCore ? ["CUSTOM_SOFTWARE"] : [],
        technologies: [],
        titleFa: `مناقصه رسمی دولتی: ${raw.originalTitle}`,
        summaryFa: "مناقصه عمومی رسمی مستلزم ثبت‌نام در سامانه دولتی، تضمین بانکی و فرم‌های رسمی ESPD است.",
        urgency: "NORMAL",
        confidenceScore: 0.95,
        intentScore: 40,
        reasoning: "Rule [v2.1-employment-remediation/PUBLIC_TENDER]: Official public sector procurement tender subject to statutory EU/national bidding barriers.",
        relevance: isDigitalCore ? "RELEVANT" : "IRRELEVANT",
        clientIntent: "PUBLIC_TENDER",
        commercialActionability: "PROCUREMENT_BARRIERS",
        ruleVersion: "v2.1-employment-remediation",
      };
    }

    // 7. General Discussion Check
    const isDiscussion = /(\bhow to\b|\bquestion about\b|\bdiscussion\b|\bportfolio review\b|\bwhat do you think\b|\blooking for advice\b|\bany advice on\b)/i.test(title);
    if (isDiscussion) {
      return {
        intent: "GENERAL_DISCUSSION",
        isQualifiedProject: false,
        isPermanentEmployment: false,
        serviceCategories: [],
        technologies: [],
        titleFa: raw.originalTitle,
        summaryFa: "بحث و تبادل نظر عمومی در انجمن‌ها و فاقد پیشنهاد تجاری مستقیم.",
        urgency: "LOW",
        confidenceScore: 0.9,
        intentScore: 20,
        reasoning: "Rule [v2.1-employment-remediation/GENERAL_DISCUSSION]: Community question, discussion, or feedback request without client hiring intent.",
        relevance: "IRRELEVANT",
        clientIntent: "GENERAL_DISCUSSION",
        commercialActionability: "INSUFFICIENT_DETAILS",
        ruleVersion: "v2.1-employment-remediation",
      };
    }

    // 8. Contractor Talent Network & B2B Staff Augmentation Disambiguation
    const isTalentNetwork = /\b(lemon\.io|toptal|gun\.io|arc\.dev|turing)\b/i.test(raw.clientRaw?.clientName || "") || /\b(lemon\.io|toptal|gun\.io)\b/i.test(text);
    const isStaffAugmentation = /\b(contract role|contract-to-hire|staff augmentation|staff aug)\b/i.test(text);
    const hasEmployeeBenefits = /\b(401k|401\(k\)|health insurance|annual salary|pension plan|paid vacation|festanstellung|cdi|social security|krankenversicherung|urlaubstage)\b/i.test(text);

    if ((isTalentNetwork || isStaffAugmentation) && !hasEmployeeBenefits) {
      return {
        intent: "CONTRACTOR_JOB",
        isQualifiedProject: false, // Disqualified for agency B2B representation because talent networks vet individual solo coders
        isPermanentEmployment: false,
        serviceCategories: ["CUSTOM_SOFTWARE"],
        technologies: [],
        titleFa: `موقعیت همکاری قراردادی: ${raw.originalTitle}`,
        summaryFa: "موقعیت همکاری فریلنسری یا قرارداد تأمین نیروی فنی (Contractor) مناسب توسعه‌دهنده انفرادی.",
        urgency: "NORMAL",
        confidenceScore: 0.9,
        intentScore: 50,
        reasoning: "Rule [v2.1-employment-remediation/CONTRACTOR_JOB]: Long-term contractor or talent-network staff augmentation role requiring solo contributor vetting.",
        relevance: "RELEVANT",
        clientIntent: "CONTRACTOR_VACANCY",
        commercialActionability: "INDIVIDUAL_ONLY",
        ruleVersion: "v2.1-employment-remediation",
      };
    }

    // 9. Employment Detection V3 (Multilingual German / English corporate employment detection & pipeline integrity)
    const isJobBoardSource = /^(arbeitnow|weworkremotely|remotive|workingnomads)/i.test(raw.sourceKey);
    const isProjectMarketplace = /^(freelancer-projects|upwork-rss|craigslist-gigs)/i.test(raw.sourceKey);
    const isExplicitContract = /\b(contract|contractor|b2b contract|freelance|freelancer|freelance developer|1099|consultant)\b/i.test(text);
    const hasExplicitClientRequest =
      /\b(seeking (an )?agency|looking for (an )?agency|hire an agency|dev shop|web studio|client project|subcontracting opportunity|website development|webseite entwicklung|neugestaltung)\b/i.test(text);

    // German AGG Gender Markers with hiring context
    const hasAggMarker = /\b(m\/w\/d|m\/f\/d|w\/m\/d|m\/w\/x|f\/m\/d|gn)\b/i.test(text);
    const hasGermanHiringContext =
      /\b(wir suchen|team|entwickler|engineer|developer|job|stellen|position|unternehmen|karriere|ab sofort|standort|gehalt|bewerbung|arbeitgeber|festanstellung|vollzeit|teilzeit|mitarbeiter|mitarbeiterin|consultant|fachkraft|aufgaben|profil|bieten)\b/i.test(text);
    const isGermanAggEmployment = hasAggMarker && (hasGermanHiringContext || isJobBoardSource);

    // German Employment Terms & Phrases (Excludes bare "wir suchen" without corporate/team context)
    const hasGermanEmploymentTerms =
      /\b(festanstellung|vollzeit|teilzeit|unbefristet|befristet|stellenangebot|stellenanzeige|stellenbeschreibung|stellenmarkt|arbeitsort|standort|dienstsitz|arbeitgeber|arbeitsvertrag|arbeitszeit|urlaubstage|30 tage urlaub|jahresgehalt|grundgehalt|monatsgehalt|tarifvertrag|altersvorsorge|betriebliche altersvorsorge|bav|weiterbildungsbudget|jobrad|mitarbeiterbenefits|sozialleistungen|krankenversicherung|mitarbeiter|mitarbeiterin)\b/i.test(text) ||
      /\b(wir suchen\s+(?:zur verstärkung|neue mitarbeiter|dich|einen mitarbeiter|eine mitarbeiterin|feste mitarbeiter|vollzeit|teilzeit|für unser team)|zur verstärkung unseres teams|unser team sucht|werde teil unseres teams|werde teil von|du bist zuständig für|das bringst du mit|was wir bieten|wir bieten dir|das bieten wir|jetzt bewerben|bewerbungsunterlagen|lebenslauf)\b/i.test(text) ||
      /\b(praktikum|werkstudent|werkstudenten|trainee|ausbildung|duales studium)\b/i.test(text);

    // English Employment Terms & Benefits
    const hasEnglishEmploymentTerms =
      /\b(full-time|full time|part-time|part time|permanent position|permanent role|permanent contract|salaried position|salaried role|annual salary|base salary|compensation package|ote|on-target earnings|in-house role|in-house position)\b/i.test(text) ||
      /\b(401\(k\)|401k|health insurance|dental and vision|medical insurance|life insurance|pension plan|paid time off|\bpto\b|paid vacation|parental leave|maternity leave|paternity leave|equity package|stock options|equal opportunity employer|\beoe\b)\b/i.test(text) ||
      /\b(join our team|we are hiring|we're hiring|hiring an engineer|hiring a developer|become part of our team|about the role|about the team|about you|what you'll do|what you will do|what we offer|our perks|perks & benefits|staff engineer|principal engineer|direct report|reporting to)\b/i.test(text) ||
      /\b(internship|intern|interns|trainee|apprenticeship)\b/i.test(text);

    // French Employment Terms
    const hasFrenchEmploymentTerms =
      /\b(cdi|cdd|temps plein|temps partiel|rémunération annuelle|salaire annuel|mutuelle d'entreprise|titres restaurant|rejoignez notre équipe)\b/i.test(text);

    // Combined Employment Evidence
    const hasEmploymentEvidence =
      isGermanAggEmployment ||
      hasGermanEmploymentTerms ||
      hasEnglishEmploymentTerms ||
      hasFrenchEmploymentTerms;

    const isEmployment =
      (hasEmploymentEvidence || normalized.isEmploymentSignal || (isJobBoardSource && normalized.isEmploymentSignal !== false && !isExplicitContract && !hasExplicitClientRequest)) &&
      !(isProjectMarketplace && !hasEmploymentEvidence);

    if (isEmployment) {
      let employmentReason = "Corporate salaried employment vacancy with employee benefits";
      if (isGermanAggEmployment) employmentReason = "German AGG gender marker (m/w/d) with employer hiring context";
      else if (hasGermanEmploymentTerms) employmentReason = "German employment vacancy keywords (Vollzeit/Festanstellung/Team/Gehalt)";
      else if (hasEnglishEmploymentTerms) employmentReason = "English salaried employment terms (full-time/salary/benefits/team)";
      else if (normalized.isEmploymentSignal) employmentReason = "Adapter signaled salaried employment vacancy";
      else if (isJobBoardSource) employmentReason = "Job board listing without freelance client procurement contract";

      return {
        intent: "PERMANENT_EMPLOYMENT_VACANCY",
        isQualifiedProject: false,
        isPermanentEmployment: true,
        serviceCategories: isDigitalCore ? ["CUSTOM_SOFTWARE"] : [],
        technologies: [],
        titleFa: `فرصت شغلی استخدام دائم: ${raw.originalTitle}`,
        summaryFa: "موقعیت شغلی برای استخدام دائمی با حقوق و مزایای سازمانی.",
        urgency: "LOW",
        confidenceScore: 0.95,
        intentScore: 20,
        reasoning: `Rule [v2.1-employment-remediation/PERMANENT_EMPLOYMENT]: ${employmentReason}.`,
        relevance: isDigitalCore ? "RELEVANT" : "IRRELEVANT",
        clientIntent: "EMPLOYMENT",
        commercialActionability: "INDIVIDUAL_ONLY",
        ruleVersion: "v2.1-employment-remediation",
      };
    }

    // 10. Agency Service Request Detection
    const isAgencyTargeted =
      /\b(digital agency|software agency|web agency|dev shop|web studio|seeking (an )?agency|looking for (an )?agency|hire an agency|partner with an agency)\b/i.test(text) &&
      !/\b(no agencies|not open to agencies|no recruiters)\b/i.test(text);
    if (isAgencyTargeted && isDigitalCore) {
      return {
        intent: "AGENCY_SERVICE_REQUEST",
        isQualifiedProject: true,
        isPermanentEmployment: false,
        serviceCategories: ["CORPORATE_WEBSITE", "CUSTOM_SOFTWARE"],
        technologies: [],
        titleFa: `درخواست همکاری شرکتی با آژانس: ${raw.originalTitle}`,
        summaryFa: "کارفرما صراحتاً به دنبال همکاری با یک شرکت یا آژانس نرم‌افزاری جهت برون‌سپاری کامل پروژه است.",
        urgency: "HIGH",
        confidenceScore: 0.95,
        intentScore: 95,
        reasoning: "Rule [v2.1-employment-remediation/AGENCY_SERVICE_REQUEST]: Client explicitly seeking agency / dev-shop partnership.",
        relevance: "RELEVANT",
        clientIntent: "DIRECT_CLIENT_REQUEST",
        commercialActionability: "ACTIONABLE",
        ruleVersion: "v2.1-employment-remediation",
      };
    }

    // 11. Positive Digital Core Services Classification (Direct Client Projects & Freelance Contracts)
    if (isDigitalCore) {
      // Service Category Mapping
      const serviceCategories: ServiceCategory[] = [];
      if (/e-commerce|shop|online-shop|shopify|woocommerce|magento|فروشگاه/i.test(text)) serviceCategories.push("ECOMMERCE_DEVELOPMENT");
      if (/redesign|re-design|überarbeitung|refactor|revamp|redesigning|بازطراحی/i.test(text)) serviceCategories.push("WEBSITE_REDESIGN");
      if (/mobile app|ios|android|react native|flutter|اپلیکیشن/i.test(text)) serviceCategories.push("CROSS_PLATFORM_MOBILE");
      if (/saas|web app|platform|portal|داشبورد|سامانه/i.test(text)) serviceCategories.push("SAAS_DEVELOPMENT", "WEB_APPLICATION");
      if (/ui\/ux|design|figma|wireframe|طراحی/i.test(text)) serviceCategories.push("UI_UX_DESIGN");
      if (/(\bseo\b|search engine optimization|suchmaschinenoptimierung|backlinks|keyword research)/i.test(text)) serviceCategories.push("SEO_OPTIMIZATION");
      if (/backend|api|database|microservice|پایگاه داده/i.test(text)) serviceCategories.push("BACKEND_API");
      if (/wordpress|wp|elementor|وردپرس/i.test(text)) serviceCategories.push("WORDPRESS_SHOPIFY");
      if (serviceCategories.length === 0) {
        if (/website|webseite|web site|site web|portal|سایت|وبسایت/i.test(text)) serviceCategories.push("CORPORATE_WEBSITE");
        else serviceCategories.push("CUSTOM_SOFTWARE");
      }

      // Technologies Detection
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

      // Positive Client Intent Gating: Must have verified project marketplace OR explicit client project procurement signals (Multilingual: EN, DE, FR, FA)
      const hasClientProjectSignals =
        /\b(build|develop|create|redesign|fix|integrate|setup|migrat|design|need|looking for|seeking|hire|want someone|rfp|quote|proposal|budget|hourly rate|client|entwickl|neugestalt|webdesign|überarbeit|programmier|erstell|gesucht|benötigt|développ|créer|création|recherch|conception)\b/i.test(text) ||
        /[\u0600-\u06FF]/.test(text) ||
        normalized.budgetType === "FIXED" ||
        normalized.budgetType === "HOURLY" ||
        Boolean(normalized.budgetAmount && normalized.budgetAmount > 0);

      const isVerifiedClientProject = isProjectMarketplace || hasClientProjectSignals;

      if (!isVerifiedClientProject) {
        return {
          intent: "CONTRACT_OPPORTUNITY",
          isQualifiedProject: false,
          isPermanentEmployment: false,
          serviceCategories,
          technologies: Array.from(techSet),
          titleFa: `بررسی فرصت بالقوه: ${raw.originalTitle.slice(0, 70)}`,
          summaryFa: "آگهی شامل کلیدواژه‌های فنی است اما فاقد درخواست مشخص کارفرما یا جزئیات برون‌سپاری پروژه است.",
          urgency: "LOW",
          confidenceScore: 0.75,
          intentScore: 35,
          reasoning: "Rule [v2.1-employment-remediation/AMBIGUOUS_TECH_SCOPE]: Contains digital core technologies but lacks explicit client project purchase intent or verified freelance contract signals. Requires manual review.",
          relevance: "RELEVANT",
          clientIntent: "UNKNOWN",
          commercialActionability: "NEEDS_MANUAL_REVIEW",
          ruleVersion: "v2.1-employment-remediation",
        };
      }

      // Check Micro-Budget Feasibility
      const isHourly = normalized.budgetType === "HOURLY" || /\b(per hour|\/hr|\/hour|hourly rate|hourly project)\b/i.test(text);
      const isFixed = normalized.budgetType === "FIXED" || /\b(fixed price|fixed-price|fixed budget)\b/i.test(text);
      let isMicroBudget = false;
      const budgetMax = normalized.budgetMax || normalized.budgetAmount || 0;
      const budgetCurrency = (normalized.budgetCurrency || "USD").toUpperCase();

      if (!isHourly && budgetMax > 0) {
        if (budgetCurrency === "USD" && budgetMax < 100) isMicroBudget = true;
        else if (budgetCurrency === "EUR" && budgetMax < 100) isMicroBudget = true;
        else if (budgetCurrency === "AUD" && budgetMax < 150) isMicroBudget = true;
        else if (budgetCurrency === "INR" && budgetMax < 8000) isMicroBudget = true;
      }

      let intent: OpportunityIntent;
      if (isHourly) {
        intent = "HOURLY_CONTRACT";
      } else if (isFixed) {
        intent = "FIXED_PRICE_PROJECT";
      } else {
        intent = "DIRECT_FREELANCE_PROJECT";
      }

      const clientIntent = isHourly ? "FREELANCE_CONTRACT" : "DIRECT_CLIENT_REQUEST";
      const commercialActionability = isMicroBudget ? "MICRO_BUDGET_INFEASIBLE" : "ACTIONABLE";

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
      const titleFa = hasFa ? raw.originalTitle : `${serviceFaMap[mainService] || "پروژه نرم‌افزاری"}: ${raw.originalTitle.slice(0, 70)}`;
      const budgetSnippet = raw.budgetRaw ? ` (بودجه: ${raw.budgetRaw})` : "";
      const summaryFa = `درخواست پروژه نرم‌افزاری در پلتفرم ${raw.sourceKey}${budgetSnippet}. خدمات موردنیاز: ${serviceCategories.join(", ")}.`;

      return {
        intent,
        isQualifiedProject: !isMicroBudget,
        isPermanentEmployment: false,
        serviceCategories,
        technologies: Array.from(techSet),
        titleFa,
        summaryFa,
        urgency: text.includes("urgent") || text.includes("asap") ? "URGENT" : "NORMAL",
        confidenceScore: 0.9,
        intentScore: isMicroBudget ? 45 : 85,
        reasoning: `Rule [v2.1-employment-remediation/DIGITAL_CORE]: Matches digital core competency (${serviceCategories.join(", ")}). Actionability: ${commercialActionability}.`,
        relevance: "RELEVANT",
        clientIntent,
        commercialActionability,
        ruleVersion: "v2.1-employment-remediation",
      };
    }

    // 12. Default Strict Fallback: When no digital core keywords match, treat as IRRELEVANT (NOT a commercial opportunity!)
    return {
      intent: "IRRELEVANT",
      isQualifiedProject: false,
      isPermanentEmployment: false,
      serviceCategories: [],
      technologies: [],
      titleFa: raw.originalTitle,
      summaryFa: "این آگهی فاقد کلیدواژه‌های تخصصی حوزه نرم‌افزار، طراحی وب و توسعه سامانه‌های دیجیتال است.",
      urgency: "LOW",
      confidenceScore: 0.85,
      intentScore: 10,
      reasoning: "Rule [v2.1-employment-remediation/DEFAULT_IRRELEVANT]: Listing lacks positive digital core keywords (web, mobile, software, cloud, UI/UX, database). Defaulted to irrelevant.",
      relevance: "IRRELEVANT",
      clientIntent: "UNKNOWN",
      commercialActionability: "INSUFFICIENT_DETAILS",
      ruleVersion: "v2.1-employment-remediation",
    };
  }
}

export const projectIntelligenceClassifier = new ProjectIntelligenceClassifier();
export default projectIntelligenceClassifier;
