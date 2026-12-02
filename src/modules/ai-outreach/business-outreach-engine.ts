import prisma from "@/lib/db/prisma";
import logger from "@/lib/logger";
import { USER_PROFILE } from "@/config/user-profile";
import {
  getOutreachSettings,
  buildExactRootMessageFa,
  buildExactRootMessageEnFallback,
  buildExactTranslationPrompts,
} from "@/config/outreach-settings";
import { emailClient } from "@/lib/email/email-client";
import { whatsappClient } from "@/modules/project-discovery/notifications/whatsapp-client";
import { GoogleGenAI } from "@google/genai";
import { getGeminiModel, isGeminiConfigured } from "@/modules/ai-scoring/gemini-service";
import { detectBusinessNiche, BusinessNicheInfo } from "./niche-personalization";
import { businessDeepInspector, DeepBusinessInspectionResult } from "./business-deep-inspector";

export interface BusinessTargetLanguage {
  code: string;
  name: string;
  company: string;
  team: string;
  lead: string;
  leadTitle: string;
  sender?: string;
  title?: string;
}

export interface GeneratedBusinessOutreach {
  draftId: string;
  opportunityId: string;
  channel: "EMAIL" | "WHATSAPP";
  languageCode: string;
  languageName: string;
  recipientContact: string | null;
  subject: string;
  body: string;
  outreachStatus: "SENT_AUTOMATICALLY" | "DRAFT_READY";
}

/**
 * Utility to reliably strip any website links or domain references from message body
 */
export function stripWebsiteUrls(text: string): string {
  if (!text) return "";
  return text
    // Remove entire lines with website labels or links (Persian, English, German, French, Spanish, etc.)
    .replace(/^[ \t]*(?:🌐|🌍|🔗|\*|-)?\s*(?:وب‌سایت(?: شرکت)?|سایت|website|site|sitio\s*web|site\s*web|unternehmenswebsite)[^\n]*$/gim, "")
    // Remove lines prompting to visit our website
    .replace(/^[ \t]*.*(?:بازدید بفرمایید|besuchen sie|visit our (?:company )?website|visiter notre site|visite nuestro sitio|visite nosso site).*$/gim, "")
    // Remove any remaining urumsima.com URLs or mentions
    .replace(/https?:\/\/(?:www\.)?urumsima\.com[^\s)\]]*/gi, "")
    .replace(/(?:www\.)?urumsima\.com/gi, "")
    // Clean up multiple blank lines
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Normalizes phone numbers to clean international format (digits only)
 */
export function normalizePhoneNumber(rawPhone?: string | null, countryCode?: string | null): string {
  if (!rawPhone) return "";
  let p = rawPhone.replace(/[^0-9+]/g, "").trim();
  if (p.startsWith("+")) p = p.slice(1);
  if (p.startsWith("00")) p = p.slice(2);

  // Iran local format 0914... -> 98914...
  if (p.startsWith("09") && p.length === 11) {
    p = `98${p.slice(1)}`;
  }
  // Turkey local format 05... -> 905...
  if (p.startsWith("05") && p.length === 11 && (countryCode === "TR" || !countryCode)) {
    p = `90${p.slice(1)}`;
  }
  // Iraq local format 07... -> 9647...
  if (p.startsWith("07") && p.length === 11 && countryCode === "IQ") {
    p = `964${p.slice(1)}`;
  }
  // UAE local format 05... -> 9715...
  if (p.startsWith("05") && p.length === 10 && countryCode === "AE") {
    p = `971${p.slice(1)}`;
  }
  // Saudi local format 05... -> 9665...
  if (p.startsWith("05") && p.length === 10 && countryCode === "SA") {
    p = `966${p.slice(1)}`;
  }
  return p;
}

export class BusinessOutreachEngine {
  /**
   * Resolve target native language and localized team identity based on country code and context hints
   */
  resolveTargetLanguage(
    countryCode?: string | null,
    hints?: { phone?: string | null; email?: string | null; text?: string | null }
  ): BusinessTargetLanguage {
    let code = (countryCode || "").toUpperCase().trim();

    // Map 3-letter ISO alpha-3 to 2-letter alpha-2
    const ISO3_MAP: Record<string, string> = {
      RUS: "RU", DEU: "DE", IRN: "IR", TUR: "TR", ARE: "AE", SAU: "SA",
      QAT: "QA", KWT: "KW", OMN: "OM", BHR: "BH", EGY: "EG", MAR: "MA",
      IRQ: "IQ", ROU: "RO", GRC: "GR", HUN: "HU", CZE: "CZ", SVK: "SK",
      POL: "PL", FRA: "FR", ITA: "IT", ESP: "ES", PRT: "PT", NLD: "NL",
      BEL: "BE", AUT: "AT", CHE: "CH", SWE: "SE", NOR: "NO", DNK: "DK",
      FIN: "FI", AZE: "AZ", KAZ: "KZ", UZB: "UZ", UKR: "UA", GBR: "GB",
      USA: "US", CAN: "CA", AUS: "AU", NZL: "NZ", ZAF: "ZA", BRA: "BR",
      MEX: "MX", COL: "CO", ARG: "AR", CHL: "CL", PER: "PE", GEO: "GE",
      ARM: "AM", BGR: "BG", SVN: "SI", LTU: "LT", LVA: "LV", EST: "EE",
    };
    if (ISO3_MAP[code]) {
      code = ISO3_MAP[code];
    }

    const p = (hints?.phone || "").replace(/[^0-9+]/g, "");
    const em = (hints?.email || "").toLowerCase().trim();
    const txt = (hints?.text || "").toLowerCase();

    // 1. Script & Text Linguistic Detection (High priority: never send Arabic to Russian text or vice versa)
    if (/[а-яА-ЯёЁ]/.test(txt) || p.startsWith("+7") || em.endsWith(".ru") || em.endsWith(".рф")) {
      code = "RU";
    } else if (/[گچپژیآ]/.test(txt) || p.startsWith("+98") || p.startsWith("0098") || em.endsWith(".ir")) {
      code = "IR";
    } else if (/[çğıöşüÇĞİÖŞÜ]/.test(txt) || p.startsWith("+90") || em.endsWith(".tr") || txt.includes("sahibinden")) {
      code = "TR";
    } else if (/[α-ωΑ-Ω]/.test(txt) || p.startsWith("+30") || em.endsWith(".gr")) {
      code = "GR";
    } else if (
      /[أإؤئءة]/.test(txt) ||
      p.startsWith("+964") ||
      p.startsWith("+971") ||
      p.startsWith("+966") ||
      p.startsWith("+974") ||
      p.startsWith("+965") ||
      p.startsWith("+968") ||
      p.startsWith("+973") ||
      p.startsWith("+20")
    ) {
      if (!code || code === "GLOBAL" || code === "EU" || code === "RU" || code === "WORLDWIDE") {
        code = p.startsWith("+964") ? "IQ" : "AE";
      }
    } else if (p.startsWith("+40") || em.endsWith(".ro") || txt.includes("romania") || txt.includes("bucuresti") || txt.includes("cluj")) {
      code = "RO";
    } else if (p.startsWith("+48") || em.endsWith(".pl") || /[ąćęłńóśźż]/.test(txt)) {
      code = "PL";
    } else if (p.startsWith("+49") || em.endsWith(".de")) {
      code = "DE";
    } else if (p.startsWith("+33") || em.endsWith(".fr")) {
      code = "FR";
    } else if (p.startsWith("+39") || em.endsWith(".it")) {
      code = "IT";
    } else if (p.startsWith("+34") || em.endsWith(".es")) {
      code = "ES";
    } else if (p.startsWith("+46") || em.endsWith(".se")) {
      code = "SE";
    } else if (p.startsWith("+47") || em.endsWith(".no")) {
      code = "NO";
    } else if (p.startsWith("+45") || em.endsWith(".dk")) {
      code = "DK";
    } else if (p.startsWith("+358") || em.endsWith(".fi")) {
      code = "FI";
    } else if (p.startsWith("+420") || em.endsWith(".cz")) {
      code = "CZ";
    } else if (p.startsWith("+421") || em.endsWith(".sk")) {
      code = "SK";
    } else if (p.startsWith("+36") || em.endsWith(".hu")) {
      code = "HU";
    } else if (p.startsWith("+55") || em.endsWith(".br")) {
      code = "BR";
    } else if (p.startsWith("+351") || em.endsWith(".pt")) {
      code = "PT";
    } else if (p.startsWith("+31") || em.endsWith(".nl")) {
      code = "NL";
    }

    if (code === "IR") {
      return {
        code: "fa",
        name: "فارسی (Persian)",
        company: "شرکت فناوری و توسعه نرم‌افزار اروم‌سیما (UrumSima)",
        team: "تیم توسعه و مهندسی نرم‌افزار شرکت اروم‌سیما (UrumSima)",
        lead: "پارسا رحمانی",
        leadTitle: "مدیر فنی و مهندس ارشد نرم‌افزار",
        sender: "تیم مهندسی شرکت اروم‌سیما",
        title: "تیم توسعه نرم‌افزار",
      };
    }

    if (["DE", "AT", "CH", "LI"].includes(code)) {
      return {
        code: "de",
        name: "Deutsch (German)",
        company: "UrumSima Technologies",
        team: "Das Software-Entwicklungsteam von UrumSima Technologies",
        lead: "UrumSima Team",
        leadTitle: "Technischer Leiter",
        sender: "Das Entwicklungsteam von UrumSima Technologies",
        title: "Software Engineering Team",
      };
    }

    if (["ES", "MX", "AR", "CO", "CL", "PE", "VE", "EC", "GT", "CU", "BO", "DO", "HN", "PY", "SV", "NI", "CR", "PR", "PA", "UY"].includes(code)) {
      return {
        code: "es",
        name: "Español (Spanish)",
        company: "UrumSima Technologies",
        team: "El equipo de ingeniería de software de UrumSima Technologies",
        lead: "UrumSima Team",
        leadTitle: "Director Técnico",
        sender: "El equipo de UrumSima Technologies",
        title: "Equipo de Ingeniería de Software",
      };
    }

    if (["FR", "BE", "MC", "LU", "SN", "CI", "CM", "CD", "CG"].includes(code)) {
      return {
        code: "fr",
        name: "Français (French)",
        company: "UrumSima Technologies",
        team: "L'équipe d'ingénierie logicielle d'UrumSima Technologies",
        lead: "UrumSima Team",
        leadTitle: "Directeur Technique",
        sender: "L'équipe d'UrumSima Technologies",
        title: "Équipe d'ingénierie",
      };
    }

    if (["BR", "PT", "AO", "MZ"].includes(code)) {
      return {
        code: "pt",
        name: "Português (Portuguese)",
        company: "UrumSima Technologies",
        team: "A equipe de engenharia da UrumSima Technologies",
        lead: "UrumSima Team",
        leadTitle: "Diretor Técnico",
        sender: "A equipe da UrumSima Technologies",
        title: "Equipe de Engenharia",
      };
    }

    if (["IT", "SM", "VA"].includes(code)) {
      return {
        code: "it",
        name: "Italiano (Italian)",
        company: "UrumSima Technologies",
        team: "Il team di sviluppo di UrumSima Technologies",
        lead: "UrumSima Team",
        leadTitle: "Direttore Tecnico",
        sender: "Il team di UrumSima Technologies",
        title: "Team di Sviluppo",
      };
    }

    if (code === "NL") {
      return {
        code: "nl",
        name: "Nederlands (Dutch)",
        company: "UrumSima Technologies",
        team: "Het engineeringteam van UrumSima Technologies",
        lead: "UrumSima Team",
        leadTitle: "Technisch Directeur",
        sender: "Het team van UrumSima Technologies",
        title: "Engineering Team",
      };
    }

    if (["AE", "SA", "QA", "OM", "KW", "BH", "EG", "MA", "JO", "LB", "IQ", "DZ", "TN", "LY", "YE", "SD", "SY"].includes(code)) {
      return {
        code: "ar",
        name: "العربية (Arabic)",
        company: "شركة أوروم سيما (UrumSima Technologies)",
        team: "فريق التطوير الهندسي في شركة أوروم سيما (UrumSima Technologies)",
        lead: "فريق أوروم سيما (UrumSima Team)",
        leadTitle: "المدير التقني",
        sender: "فريق شركة أوروم سيما",
        title: "فريق التطوير الهندسي",
      };
    }

    if (["RU", "KZ", "BY", "KG", "UZ", "TJ", "AM"].includes(code)) {
      return {
        code: "ru",
        name: "Русский (Russian)",
        company: "UrumSima Technologies",
        team: "Команда инженеров-разработчиков UrumSima Technologies",
        lead: "Команда UrumSima",
        leadTitle: "Технический директор",
        sender: "Команда UrumSima Technologies",
        title: "Инженерная команда",
      };
    }

    if (["TR", "CY"].includes(code)) {
      return {
        code: "tr",
        name: "Türkçe (Turkish)",
        company: "UrumSima Technologies",
        team: "UrumSima Technologies Yazılım Mühendisliği Ekibi",
        lead: "UrumSima Team",
        leadTitle: "Teknik Lider",
        sender: "UrumSima Technologies Ekibi",
        title: "Yazılım Mühendisliği Ekibi",
      };
    }

    if (["RO", "MD"].includes(code)) {
      return {
        code: "ro",
        name: "Română (Romanian)",
        company: "UrumSima Technologies",
        team: "Echipa de inginerie software UrumSima Technologies",
        lead: "UrumSima Team",
        leadTitle: "Director Tehnic",
        sender: "Echipa UrumSima Technologies",
        title: "Echipa de Dezvoltare",
      };
    }

    if (code === "GR") {
      return {
        code: "el",
        name: "Ελληνικά (Greek)",
        company: "UrumSima Technologies",
        team: "Η ομάδα μηχανικών λογισμικού της UrumSima Technologies",
        lead: "UrumSima Team",
        leadTitle: "Τεχνικός Διευθυντής",
        sender: "Η ομάδα της UrumSima Technologies",
        title: "Ομάδα Μηχανικών",
      };
    }

    if (code === "HU") {
      return {
        code: "hu",
        name: "Magyar (Hungarian)",
        company: "UrumSima Technologies",
        team: "Az UrumSima Technologies szoftverfejlesztő csapata",
        lead: "UrumSima Team",
        leadTitle: "Műszaki vezető",
        sender: "Az UrumSima Technologies csapata",
        title: "Mérnökcsapat",
      };
    }

    if (code === "CZ") {
      return {
        code: "cs",
        name: "Čeština (Czech)",
        company: "UrumSima Technologies",
        team: "Vývojový tým UrumSima Technologies",
        lead: "UrumSima Team",
        leadTitle: "Technický ředitel",
        sender: "Tým UrumSima Technologies",
        title: "Vývojový tým",
      };
    }

    if (code === "SK") {
      return {
        code: "sk",
        name: "Slovenčina (Slovak)",
        company: "UrumSima Technologies",
        team: "Vývojový tím UrumSima Technologies",
        lead: "UrumSima Team",
        leadTitle: "Technický riaditeľ",
        sender: "Tím UrumSima Technologies",
        title: "Vývojový tím",
      };
    }

    if (code === "PL") {
      return {
        code: "pl",
        name: "Polski (Polish)",
        company: "UrumSima Technologies",
        team: "Zespół inżynierów oprogramowania UrumSima Technologies",
        lead: "UrumSima Team",
        leadTitle: "Dyrektor Techniczny",
        sender: "Zespół UrumSima Technologies",
        title: "Zespół Inżynierów",
      };
    }

    if (code === "BG") {
      return {
        code: "bg",
        name: "Български (Bulgarian)",
        company: "UrumSima Technologies",
        team: "Инженерният софтуерен екип на UrumSima Technologies",
        lead: "UrumSima Team",
        leadTitle: "Технически ръководител",
        sender: "Екипът на UrumSima Technologies",
        title: "Инженерен екип",
      };
    }

    if (code === "UA") {
      return {
        code: "uk",
        name: "Українська (Ukrainian)",
        company: "UrumSima Technologies",
        team: "Команда розробників UrumSima Technologies",
        lead: "Команда UrumSima",
        leadTitle: "Технічний директор",
        sender: "Команда UrumSima Technologies",
        title: "Команда розробників",
      };
    }

    if (code === "SE") {
      return {
        code: "sv",
        name: "Svenska (Swedish)",
        company: "UrumSima Technologies",
        team: "Utvecklingsteamet på UrumSima Technologies",
        lead: "UrumSima Team",
        leadTitle: "Teknisk chef",
        sender: "Teamet på UrumSima Technologies",
        title: "Utvecklingsteam",
      };
    }

    if (code === "DK") {
      return {
        code: "da",
        name: "Dansk (Danish)",
        company: "UrumSima Technologies",
        team: "Udviklingsteamet hos UrumSima Technologies",
        lead: "UrumSima Team",
        leadTitle: "Teknisk direktør",
        sender: "Teamet hos UrumSima Technologies",
        title: "Udviklingsteam",
      };
    }

    if (code === "NO") {
      return {
        code: "no",
        name: "Norsk (Norwegian)",
        company: "UrumSima Technologies",
        team: "Utviklingsteamet hos UrumSima Technologies",
        lead: "UrumSima Team",
        leadTitle: "Teknisk leder",
        sender: "Teamet hos UrumSima Technologies",
        title: "Utviklingsteam",
      };
    }

    if (code === "FI") {
      return {
        code: "fi",
        name: "Suomi (Finnish)",
        company: "UrumSima Technologies",
        team: "UrumSima Technologies -ohjelmistokehitystiimi",
        lead: "UrumSima Team",
        leadTitle: "Tekninen johtaja",
        sender: "UrumSima Technologies -tiimi",
        title: "Kehitystiimi",
      };
    }

    if (code === "JP") {
      return {
        code: "ja",
        name: "日本語 (Japanese)",
        company: "UrumSima Technologies",
        team: "UrumSima Technologies エンジニアリングチーム",
        lead: "UrumSima Team",
        leadTitle: "テクニカルリード",
        sender: "UrumSima Technologies チーム",
        title: "開発チーム",
      };
    }

    if (code === "KR") {
      return {
        code: "ko",
        name: "한국어 (Korean)",
        company: "UrumSima Technologies",
        team: "UrumSima Technologies 엔지니어링 팀",
        lead: "UrumSima Team",
        leadTitle: "기술 총괄",
        sender: "UrumSima Technologies 팀",
        title: "엔지니어링 팀",
      };
    }

    if (["CN", "TW", "HK"].includes(code)) {
      return {
        code: "zh",
        name: "中文 (Chinese)",
        company: "UrumSima Technologies",
        team: "UrumSima Technologies 软件研发团队",
        lead: "UrumSima Team",
        leadTitle: "技术总监",
        sender: "UrumSima Technologies 团队",
        title: "研发团队",
      };
    }

    // English Default
    return {
      code: "en",
      name: "English",
      company: "UrumSima Technologies",
      team: "The Engineering Team at UrumSima Technologies",
      lead: "UrumSima Team",
      leadTitle: "Technical Lead",
      sender: "The Engineering Team at UrumSima Technologies",
      title: "Software Engineering Team",
    };
  }

  /**
   * Generates a tailored pitch for a business lead offering a free custom prototype
   */
  async generateBusinessOutreach(opportunityId: string): Promise<GeneratedBusinessOutreach> {
    const opp = await prisma.opportunity.findUnique({
      where: { id: opportunityId },
      include: {
        businessLead: true,
        contacts: true,
        audits: {
          where: { status: "COMPLETED" },
          orderBy: { completedAt: "desc" },
          take: 1,
        },
      },
    });

    if (!opp) {
      throw new Error(`Opportunity with ID "${opportunityId}" not found`);
    }

    const b = opp.businessLead;

    // Identify primary contact channel
    const targetEmail = b?.email || opp.contacts.find((c) => c.type === "EMAIL")?.value || null;
    const targetPhone =
      b?.whatsappPhone ||
      b?.phone ||
      opp.contacts.find((c) => c.type === "WHATSAPP")?.value ||
      opp.contacts.find((c) => c.type === "PHONE")?.value ||
      null;

    const lang = this.resolveTargetLanguage(opp.countryCode, {
      phone: targetPhone,
      email: targetEmail,
      text: `${opp.title} ${opp.summary || ""} ${opp.city || ""}`,
    });

    // Strict User Mandate: If the business has a phone/WhatsApp number, WHATSAPP is 100% strictly prioritized!
    const channel: "WHATSAPP" | "EMAIL" = targetPhone ? "WHATSAPP" : "EMAIL";
    const recipientContact = targetPhone || targetEmail;

    const hasWebsite = Boolean(b?.officialWebsiteUrl && b.officialWebsiteUrl.trim().length > 3);
    const websiteUrl = b?.officialWebsiteUrl || "";
    const qualityScore = b?.websiteQualityScore ?? 0;
    const isWeakWebsite = hasWebsite && qualityScore < 60;

    const category = b?.businessType || b?.industryKey || "Business";
    const categoryLabels = Array.isArray(b?.categoryLabels)
      ? (b.categoryLabels as string[])
      : typeof b?.categoryLabels === "string"
      ? JSON.parse(b.categoryLabels || "[]")
      : [];

    const nicheInfo = detectBusinessNiche({
      title: opp.title,
      industryKey: b?.industryKey,
      businessType: b?.businessType,
      categoryLabels,
      summary: opp.summary,
    });

    const location = [opp.city, opp.countryName].filter(Boolean).join(", ");

    // 0. Perform Deep Business & Instagram Inspection before drafting outreach
    let deepInspection: DeepBusinessInspectionResult | null = null;
    try {
      deepInspection = await businessDeepInspector.inspectBusiness(opportunityId);
    } catch (inspErr: any) {
      logger.warn(`[BusinessOutreach] Deep inspection warning for ${opportunityId}: ${inspErr.message}`);
    }

    const websiteCondition = !hasWebsite
      ? "HAS_NO_WEBSITE"
      : isWeakWebsite
      ? "HAS_WEAK_WEBSITE"
      : "WEBSITE_UPGRADE_POTENTIAL";

    const observedProductsText = deepInspection?.observedProducts?.length
      ? deepInspection.observedProducts.join(", ")
      : nicheInfo.productFocus;

    const criticalNeedsText = deepInspection?.criticalDigitalNeeds?.length
      ? deepInspection.criticalDigitalNeeds.map((n) => `  * ${n}`).join("\n")
      : "  * Needs a modern, dedicated 24/7 web presence to capture high-intent customers.";

    const isFa = lang.code === "fa";
    const { systemPrompt, userPrompt } = buildExactTranslationPrompts(opp.title, lang.name, lang.code);

    let parsedResult: { subject: string; body: string } | null = null;

    if (isFa) {
      // Exact Persian root text from settings with recipient name in the greeting
      parsedResult = {
        subject: `پیشنهاد همکاری با ${opp.title} - تیم اروم‌سیما`,
        body: buildExactRootMessageFa(opp.title),
      };
    }

    // 1. Primary: Groq AI (only for non-Persian translation of exact root message)
    if (!parsedResult && process.env.GROQ_API_KEY) {
      try {
        const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "llama-3.3-70b-versatile",
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userPrompt },
            ],
            response_format: { type: "json_object" },
            temperature: 0.4,
            max_tokens: 1200,
          }),
          signal: AbortSignal.timeout(12000),
        });
        if (groqRes.ok) {
          const data = await groqRes.json();
          const content = data.choices?.[0]?.message?.content?.trim();
          if (content) parsedResult = JSON.parse(content);
        } else {
          const errText = await groqRes.text();
          logger.warn(`[BusinessOutreach] Groq returned ${groqRes.status}: ${errText}. Trying OpenRouter...`);
        }
      } catch (groqErr: any) {
        logger.warn(`[BusinessOutreach] Groq failed: ${groqErr.message}. Trying OpenRouter...`);
      }
    }

    // 2. Secondary: OpenRouter AI (Llama 3.3 70B)
    if (!parsedResult && process.env.OPENROUTER_API_KEY) {
      try {
        const openRouterRes = await fetch("https://openrouter.ai/api/v1/chat/completions", {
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
            temperature: 0.45,
            max_tokens: 1200,
          }),
          signal: AbortSignal.timeout(15000),
        });
        if (openRouterRes.ok) {
          const data = await openRouterRes.json();
          const content = data.choices?.[0]?.message?.content?.trim();
          if (content) parsedResult = JSON.parse(content);
        } else {
          const errText = await openRouterRes.text();
          logger.warn(`[BusinessOutreach] OpenRouter returned ${openRouterRes.status}: ${errText}`);
        }
      } catch (orErr: any) {
        logger.warn(`[BusinessOutreach] OpenRouter failed: ${orErr.message}. Trying Gemini...`);
      }
    }

    // 3. Tertiary: Gemini AI
    if (!parsedResult && isGeminiConfigured()) {
      try {
        const ai = new GoogleGenAI();
        const model = getGeminiModel();
        const res = await ai.models.generateContent({
          model,
          contents: `${systemPrompt}\n\n${userPrompt}`,
          config: {
            responseMimeType: "application/json",
            temperature: 0.4,
          },
        });
        const text = res.text?.trim();
        if (text) parsedResult = JSON.parse(text);
      } catch (geminiErr: any) {
        logger.warn(`[BusinessOutreach] Gemini generation failed: ${geminiErr.message}. Trying Cohere...`);
      }
    }

    // 4. Quaternary: Cohere AI
    if (!parsedResult && process.env.COHERE_API_KEY) {
      try {
        const cohereRes = await fetch("https://api.cohere.com/v2/chat", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${process.env.COHERE_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "command-r-plus-08-2024",
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userPrompt },
            ],
            response_format: { type: "json_object" },
            temperature: 0.4,
          }),
          signal: AbortSignal.timeout(15000),
        });
        if (cohereRes.ok) {
          const coData = await cohereRes.json();
          const content = coData.message?.content?.[0]?.text?.trim();
          if (content) parsedResult = JSON.parse(content);
        }
      } catch (coErr: any) {
        logger.warn(`[BusinessOutreach] Cohere fallback failed: ${coErr.message}. Trying OpenAI...`);
      }
    }

    // 5. Quinary: OpenAI ChatGPT
    if (!parsedResult && process.env.OPENAI_API_KEY) {
      try {
        const openAiRes = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: process.env.OPENAI_MODEL || "gpt-4o",
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userPrompt },
            ],
            response_format: { type: "json_object" },
            temperature: 0.4,
          }),
          signal: AbortSignal.timeout(15000),
        });
        if (openAiRes.ok) {
          const data = await openAiRes.json();
          const content = data.choices?.[0]?.message?.content?.trim();
          if (content) parsedResult = JSON.parse(content);
        }
      } catch (openAiErr: any) {
        logger.warn(`[BusinessOutreach] OpenAI fallback failed: ${openAiErr.message}`);
      }
    }

    // 4. Deterministic Fail-safe Template
    if (!parsedResult || !parsedResult.body) {
      parsedResult = this.generateDeterministicBusinessPitch(opp, b, lang, websiteCondition, nicheInfo, deepInspection);
    }

    const subject = parsedResult.subject || `Idea for ${opp.title} - UrumSima`;
    const body = stripWebsiteUrls(parsedResult.body);

    // Dispatch Proposal / Pitch: Strictly WhatsApp FIRST, and then Email
    let outreachStatus: "SENT_AUTOMATICALLY" | "DRAFT_READY" = "DRAFT_READY";
    let sentViaWhatsApp = false;
    let sentViaEmail = false;
    let finalChannel: "EMAIL" | "WHATSAPP" = channel;
    let finalRecipientContact: string | null = recipientContact;

    // STEP 1: Attempt WhatsApp Dispatch First (Strict User Mandate: Always WhatsApp First)
    if (targetPhone && process.env.WHATSAPP_ENABLED === "true") {
      const cleanPhone = normalizePhoneNumber(targetPhone, opp.countryCode);
      if (cleanPhone.length >= 8) {
        try {
          logger.info(`[BusinessOutreach] 💬 Step 1: Dispatching proposal via WhatsApp to +${cleanPhone} (${opp.title})...`);
          const waResult = await whatsappClient.sendTextMessage(cleanPhone, body);
          if (waResult.success) {
            sentViaWhatsApp = true;
            outreachStatus = "SENT_AUTOMATICALLY";
            finalChannel = "WHATSAPP";
            finalRecipientContact = `+${cleanPhone}`;
            logger.info(`[BusinessOutreach] ✔ Successfully sent WhatsApp message to +${cleanPhone} (MsgId: ${waResult.messageId})`);
          } else {
            logger.warn(`[BusinessOutreach] WhatsApp dispatch failed: ${waResult.error}. Moving to Email...`);
          }
        } catch (waErr: any) {
          logger.warn(`[BusinessOutreach] WhatsApp dispatch error: ${waErr.message}. Moving to Email...`);
        }
      }
    }

    // STEP 2: Attempt Email Dispatch Second (Strict User Mandate: then Email)
    if (targetEmail && targetEmail.includes("@") && emailClient.isConfigured()) {
      try {
        logger.info(`[BusinessOutreach] 📧 Step 2: Dispatching proposal via Email to ${targetEmail} (${opp.title})...`);
        const emailResult = await emailClient.sendEmail({
          to: targetEmail,
          subject,
          text: body,
        });

        if (emailResult.success) {
          sentViaEmail = true;
          outreachStatus = "SENT_AUTOMATICALLY";
          if (!sentViaWhatsApp) {
            finalChannel = "EMAIL";
            finalRecipientContact = targetEmail;
          }
          logger.info(`[BusinessOutreach] ✔ Successfully sent Email to ${targetEmail} (MsgId: ${emailResult.messageId})`);
        } else {
          logger.warn(`[BusinessOutreach] Email dispatch failed: ${emailResult.error}`);
        }
      } catch (mailErr: any) {
        logger.error(`[BusinessOutreach] Email dispatch exception: ${mailErr.message}`);
      }
    }

    if (!finalRecipientContact) {
      finalRecipientContact = targetPhone || targetEmail || null;
    }

    // Persist to database in prisma.outreachDraft
    const draftStatus = outreachStatus === "SENT_AUTOMATICALLY" ? "SENT_MANUALLY" : "DRAFT";
    const sentDate = outreachStatus === "SENT_AUTOMATICALLY" ? new Date() : null;

    const existingDraft = await prisma.outreachDraft.findFirst({
      where: { opportunityId: opp.id },
      orderBy: { createdAt: "desc" },
    });

    let draftId: string;
    if (existingDraft) {
      const updated = await prisma.outreachDraft.update({
        where: { id: existingDraft.id },
        data: {
          channel: finalChannel,
          language: lang.code,
          subject,
          body,
          status: draftStatus as any,
          manuallySentAt: sentDate || existingDraft.manuallySentAt,
          generatedBy: "BUSINESS_OUTREACH_ENGINE",
        },
      });
      draftId = updated.id;
    } else {
      const created = await prisma.outreachDraft.create({
        data: {
          opportunity: { connect: { id: opp.id } },
          channel: finalChannel,
          language: lang.code,
          subject,
          body,
          status: draftStatus as any,
          manuallySentAt: sentDate,
          generatedBy: "BUSINESS_OUTREACH_ENGINE",
        },
      });
      draftId = created.id;
    }

    // Record Activity if sent automatically
    if (outreachStatus === "SENT_AUTOMATICALLY") {
      const channelsUsed = [sentViaWhatsApp ? "واتساپ" : "", sentViaEmail ? "ایمیل" : ""].filter(Boolean).join(" و ");
      await prisma.activity.create({
        data: {
          opportunityId: opp.id,
          type: "OUTREACH_LOGGED",
          description: `پیشنهاد تیم اروم‌سیما از طریق ${channelsUsed} به ${finalRecipientContact} ارسال شد.`,
          metadata: {
            channels: { whatsapp: sentViaWhatsApp, email: sentViaEmail },
            recipient: finalRecipientContact,
            sentAt: new Date().toISOString(),
          },
        },
      }).catch(() => {});
    }

    // Update opportunity status
    const targetStatus = outreachStatus === "SENT_AUTOMATICALLY" ? "CONTACTED_MANUALLY" : "OUTREACH_DRAFT_READY";
    await prisma.opportunity.update({
      where: { id: opp.id },
      data: { status: targetStatus as any, lastSeenAt: new Date() },
    });

    return {
      draftId,
      opportunityId: opp.id,
      channel: finalChannel,
      languageCode: lang.code,
      languageName: lang.name,
      recipientContact: finalRecipientContact,
      subject,
      body,
      outreachStatus,
    };
  }

  /**
   * Deterministic high-converting templates for business prototype offers
   * Deeply personalized to the detected business niche & written 100% from the TEAM perspective!
   */
  private generateDeterministicBusinessPitch(
    opp: any,
    _b: any,
    lang: BusinessTargetLanguage,
    _websiteCondition: string,
    _nicheInfo?: BusinessNicheInfo,
    _deepInspection?: DeepBusinessInspectionResult | null
  ): { subject: string; body: string } {
    if (lang.code === "fa") {
      return {
        subject: `پیشنهاد همکاری با ${opp.title} - تیم اروم‌سیما`,
        body: buildExactRootMessageFa(opp.title),
      };
    }

    return {
      subject: `Collaboration Proposal for ${opp.title} - UrumSima Team`,
      body: buildExactRootMessageEnFallback(opp.title),
    };
  }

  /**
   * Batch process all business leads that have direct contact and no/weak website
   * Systematically covers BOTH previously found/audited businesses and newly discovered ones!
   */
  async processBatchPendingLeads(limit = 20): Promise<{
    processed: number;
    emailed: number;
    drafted: number;
    skipped: number;
  }> {
    logger.info(`[BusinessOutreach] Running batch outreach for up to ${limit} pending business leads...`);

    const baseWhere = {
      type: "BUSINESS_LEAD" as const,
      isDoNotContact: false,
      status: { notIn: ["DO_NOT_CONTACT", "CONTACTED_MANUALLY", "REPLIED", "OUTREACH_DRAFT_READY"] as any },
      outreachDrafts: {
        none: {
          status: { in: ["SENT_MANUALLY", "REPLIED"] as any },
        },
      },
      // User Mandate: "اگر یک مورد کسب و کار خیلی خوب پیدا شد به اون هم ارسال بشه"
      // Only select top-tier / high-potential businesses with direct contacts
      AND: [
        {
          OR: [
            { scoreOverall: { gte: 75 } },
            { businessLead: { businessPotentialScore: { gte: 75 } } },
            { businessLead: { opportunityScore: { gte: 75 } } },
          ],
        },
      ],
      OR: [
        { businessLead: { phone: { not: null } } },
        { businessLead: { whatsappPhone: { not: null } } },
        { contacts: { some: { type: { in: ["PHONE", "WHATSAPP"] as any } } } },
        { businessLead: { email: { not: null } } },
        { contacts: { some: { type: "EMAIL" as any } } },
      ],
    };

    // User Priority Mandate:
    // 1. Iran FIRST (All Iranian businesses)
    // 2. Turkey & Sahibinden (TR)
    // 3. Middle East: Iraq, UAE (Dubai), Saudi, Qatar, Kuwait, Oman, Bahrain, Egypt, Morocco
    // 4. Rest of the world
    const candidates: any[] = [];
    const collectedIds = new Set<string>();

    const fetchTier = async (whereCondition: any, needed: number) => {
      if (needed <= 0) return;
      const list = await prisma.opportunity.findMany({
        where: {
          ...baseWhere,
          ...whereCondition,
          id: { notIn: Array.from(collectedIds) },
        },
        include: { businessLead: true, contacts: true },
        take: needed,
        orderBy: [{ scoreOverall: "desc" }, { createdAt: "asc" }],
      });
      for (const item of list) {
        if (!collectedIds.has(item.id)) {
          collectedIds.add(item.id);
          candidates.push(item);
        }
      }
    };

    // Tier 1: Iran FIRST
    await fetchTier(
      { OR: [{ countryCode: "IR" }, { countryName: { contains: "Iran", mode: "insensitive" } }] },
      limit - candidates.length
    );

    // Tier 2: Turkey (TR & Sahibinden)
    await fetchTier(
      { OR: [{ countryCode: "TR" }, { countryName: { contains: "Turkey", mode: "insensitive" } }] },
      limit - candidates.length
    );

    // Tier 3: Middle East (Iraq, Dubai/UAE, Saudi Arabia, Qatar, Kuwait, Oman, Bahrain, Egypt, Morocco)
    await fetchTier(
      {
        countryCode: { in: ["IQ", "AE", "SA", "QA", "KW", "OM", "BH", "EG", "MA"] },
      },
      limit - candidates.length
    );

    // Tier 4: Rest of the world
    await fetchTier({}, limit - candidates.length);

    let emailed = 0;
    let drafted = 0;
    let skipped = 0;

    for (const opp of candidates) {
      try {
        const result = await this.generateBusinessOutreach(opp.id);
        if (result.outreachStatus === "SENT_AUTOMATICALLY") emailed++;
        else drafted++;

        // Gentle pause between sends to be 100% compliant with SMTP rates
        await new Promise((resolve) => setTimeout(resolve, 600));
      } catch (err: any) {
        logger.warn(`[BusinessOutreach] Error processing ${opp.id}: ${err.message}`);
        skipped++;
      }
    }

    logger.info(
      `[BusinessOutreach] Batch run completed: ${candidates.length} processed (${emailed} emailed, ${drafted} drafted, ${skipped} skipped)`
    );

    return {
      processed: candidates.length,
      emailed,
      drafted,
      skipped,
    };
  }
}

export const businessOutreachEngine = new BusinessOutreachEngine();
export default businessOutreachEngine;
