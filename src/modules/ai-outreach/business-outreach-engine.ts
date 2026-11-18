import prisma from "@/lib/db/prisma";
import logger from "@/lib/logger";
import { USER_PROFILE } from "@/config/user-profile";
import { emailClient } from "@/lib/email/email-client";
import { whatsappClient } from "@/modules/project-discovery/notifications/whatsapp-client";
import { GoogleGenAI } from "@google/genai";
import { getGeminiModel, isGeminiConfigured } from "@/modules/ai-scoring/gemini-service";
import { detectBusinessNiche, BusinessNicheInfo } from "./niche-personalization";

export interface BusinessTargetLanguage {
  code: string;
  name: string;
  company: string;
  sender: string;
  title: string;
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

export class BusinessOutreachEngine {
  /**
   * Resolve target native language and localized identity based on country code and context hints
   */
  resolveTargetLanguage(
    countryCode?: string | null,
    hints?: { phone?: string | null; email?: string | null; text?: string | null }
  ): BusinessTargetLanguage {
    let code = (countryCode || "").toUpperCase().trim();

    // If countryCode is generic or missing, infer from phone prefix, email domain, or text scripts
    if (!code || code === "GLOBAL" || code === "EU") {
      const p = (hints?.phone || "").replace(/[^0-9+]/g, "");
      const em = (hints?.email || "").toLowerCase().trim();
      const txt = hints?.text || "";

      if (p.startsWith("+98") || p.startsWith("0098") || em.endsWith(".ir") || /[گچپژیآ]/.test(txt)) {
        code = "IR";
      } else if (p.startsWith("+49") || p.startsWith("0049") || em.endsWith(".de")) {
        code = "DE";
      } else if (p.startsWith("+43") || em.endsWith(".at")) {
        code = "AT";
      } else if (p.startsWith("+41") || em.endsWith(".ch")) {
        code = "CH";
      } else if (p.startsWith("+33") || p.startsWith("0033") || em.endsWith(".fr")) {
        code = "FR";
      } else if (p.startsWith("+32") || em.endsWith(".be")) {
        code = "BE";
      } else if (p.startsWith("+34") || em.endsWith(".es")) {
        code = "ES";
      } else if (p.startsWith("+39") || em.endsWith(".it")) {
        code = "IT";
      } else if (p.startsWith("+31") || em.endsWith(".nl")) {
        code = "NL";
      } else if (p.startsWith("+90") || em.endsWith(".tr")) {
        code = "TR";
      } else if (p.startsWith("+7") || em.endsWith(".ru") || /[а-яА-ЯёЁ]/.test(txt)) {
        code = "RU";
      } else if (p.startsWith("+55") || em.endsWith(".br")) {
        code = "BR";
      } else if (p.startsWith("+971") || p.startsWith("+966") || p.startsWith("+965") || p.startsWith("+974") || /[أإؤئء]/.test(txt)) {
        code = "AE";
      }
    }

    if (code === "IR") {
      return {
        code: "fa",
        name: "فارسی (Persian)",
        company: "شرکت فناوری و توسعه نرم‌افزار اروم‌سیما (UrumSima)",
        sender: "پارسا رحمانی",
        title: "مدیر فنی و مهندس ارشد نرم‌افزار",
      };
    }

    if (["DE", "AT", "CH"].includes(code)) {
      return {
        code: "de",
        name: "Deutsch (German)",
        company: "UrumSima Technologies",
        sender: "Parsa Rahmani",
        title: "Technischer Leiter & Senior Software-Ingenieur",
      };
    }

    if (["ES", "MX", "AR", "CO", "CL", "PE", "VE", "EC", "GT", "CU", "BO", "DO", "HN", "PY", "SV", "NI", "CR", "PR", "PA", "UY"].includes(code)) {
      return {
        code: "es",
        name: "Español (Spanish)",
        company: "UrumSima Technologies",
        sender: "Parsa Rahmani",
        title: "Director Técnico & Ingeniero de Software",
      };
    }

    if (["FR", "BE", "MC"].includes(code)) {
      return {
        code: "fr",
        name: "Français (French)",
        company: "UrumSima Technologies",
        sender: "Parsa Rahmani",
        title: "Directeur Technique & Ingénieur Logiciel",
      };
    }

    if (["BR", "PT"].includes(code)) {
      return {
        code: "pt",
        name: "Português (Portuguese)",
        company: "UrumSima Technologies",
        sender: "Parsa Rahmani",
        title: "Diretor Técnico & Engenheiro de Software",
      };
    }

    if (code === "IT") {
      return {
        code: "it",
        name: "Italiano (Italian)",
        company: "UrumSima Technologies",
        sender: "Parsa Rahmani",
        title: "Direttore Tecnico & Senior Software Engineer",
      };
    }

    if (code === "NL") {
      return {
        code: "nl",
        name: "Nederlands (Dutch)",
        company: "UrumSima Technologies",
        sender: "Parsa Rahmani",
        title: "Technisch Directeur & Software Engineer",
      };
    }

    if (["AE", "SA", "QA", "OM", "KW", "BH", "EG", "MA", "JO", "LB"].includes(code)) {
      return {
        code: "ar",
        name: "العربية (Arabic)",
        company: "شركة أوروم سيما (UrumSima Technologies)",
        sender: "پارسا رحماني (Parsa Rahmani)",
        title: "المدير التقني ومهندس البرمجيات",
      };
    }

    if (["RU", "KZ", "BY", "KG", "UZ"].includes(code)) {
      return {
        code: "ru",
        name: "Русский (Russian)",
        company: "UrumSima Technologies",
        sender: "Парса Рахмани (Parsa Rahmani)",
        title: "Технический директор и ведущий инженер",
      };
    }

    if (code === "TR") {
      return {
        code: "tr",
        name: "Türkçe (Turkish)",
        company: "UrumSima Technologies",
        sender: "Parsa Rahmani",
        title: "Teknik Lider & Kıdemli Yazılım Mühendisi",
      };
    }

    // English Default
    return {
      code: "en",
      name: "English",
      company: "UrumSima Technologies",
      sender: "Parsa Rahmani",
      title: "Technical Lead & Senior Software Engineer",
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

    const channel: "EMAIL" | "WHATSAPP" = targetEmail ? "EMAIL" : "WHATSAPP";
    const recipientContact = targetEmail || targetPhone;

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

    const websiteCondition = !hasWebsite
      ? "HAS_NO_WEBSITE"
      : isWeakWebsite
      ? "HAS_WEAK_WEBSITE"
      : "WEBSITE_UPGRADE_POTENTIAL";

    // System prompt enforcing the exact narrative and strict monolingual output
    const systemPrompt = `You are ${lang.sender}, ${lang.title} at ${lang.company}.
You are writing a direct, warm, high-converting first outreach message to the business owner or management of "${opp.title}" in ${location}.

STRICT MONOLINGUAL MANDATE (ZERO FOREIGN SCRIPT OR WORDS):
- Write 100% EXCLUSIVELY in ${lang.name} (code: ${lang.code}).
- Do NOT mix scripts or languages under any circumstances.
- If writing in English: Use STRICTLY English letters. Never use Persian/Arabic script anywhere.
- If writing in Persian: Use STRICTLY Persian script.
- If writing in German: 100% pure German.
- If writing in Spanish: 100% pure Spanish.

CRITICAL PRODUCT & SERVICE PERSONALIZATION MANDATE (MANDATORY):
- You MUST explicitly talk about and praise the SPECIFIC products and services offered by this business!
- For example:
  * If this is a SHOE STORE / FOOTWEAR BRAND (shoes, footwear): You MUST explicitly praise their shoe collection, footwear designs, leather/materials, stitching, durability, and comfort (e.g. in Persian: "کفش‌های بسیار باکیفیت و خوش‌دوختی دارید و واقعاً کیفیت دوخت و متریال چرم کارتان ستودنی است").
  * If this is a RESTAURANT / CAFE: You MUST explicitly praise their delicious dishes, appetizing recipes, fresh ingredients, and cozy dining atmosphere.
  * If this is a DENTAL CLINIC / DENTIST: You MUST explicitly praise their gentle patient care, advanced modern dental technology, clinical hygiene, and healthy smiles.
  * If this is an AUTO REPAIR / CAR SERVICE / DEALER: You MUST explicitly praise their automotive diagnostic precision, mechanic craftsmanship, reliability, and vehicle care.
  * If this is a CONSTRUCTION / ARCHITECTURE FIRM: You MUST explicitly praise their architectural design, structural excellence, and interior craftsmanship.
  * If this is a HOTEL / HOSPITALITY: You MUST explicitly praise their room comfort, relaxing ambiance, and hospitable guest care.
  * If this is a FASHION BOUTIQUE: You MUST explicitly praise their stylish apparel line, fabrics, and contemporary trend curation.
  * If this is a BEAUTY SALON: You MUST explicitly praise their styling artistry, skin/hair treatments, and personal care.
  * For any other business: Identify their exact product or service and authentically admire THAT concrete product or craftsmanship!
- NEVER send a generic message like "I saw your business in the industry and you do great work". That is strictly prohibited! Talk directly about their actual offerings!
- Connect the FREE interactive prototype offer directly to showcasing those specific products/services (e.g. for shoes: a digital catalog with high-res photos, sizing and direct ordering; for a restaurant: a digital interactive menu with table reservation; for a clinic: an online appointment booking and doctor profile portal).

MANDATORY MESSAGE FLOW & STRATEGY:
1. Warm, respectful, human greeting addressed to ${opp.title}.
2. Introduction: Introduce yourself as ${lang.sender}, representing the software and digital solutions company ${lang.company}.
3. Sincere Admiration for their Products/Services: Speak specifically and enthusiastically about the high quality of their ${nicheInfo.productFocus}.
4. Specific Digital Opportunity:
${
  websiteCondition === "HAS_NO_WEBSITE"
    ? `   - Mention that you noticed they currently do not have a dedicated modern website. A bespoke, fast website will act as a 24/7 digital storefront to showcase their ${nicheInfo.productFocus}, bring them more local customers in ${location}, and elevate their brand credibility.`
    : `   - Mention that you reviewed their current website (${websiteUrl}) and identified practical opportunities to improve mobile speed, modern UI design, and customer conversion rates to help them generate significantly more sales.`
}
5. THE IRRESISTIBLE VALUE PROPOSITION (FREE INITIAL PROTOTYPE):
   - Explicitly offer: "I can design and build an initial live interactive prototype / preview of your new website completely for FREE, with zero commitment, tailored specifically to highlight your ${nicheInfo.productFocus}. If you like it and it fits your taste, we can discuss finalizing and launching it together."
6. Gentle Low-friction Call-to-Action:
   - Ask gently: Would you like me to prepare a free preview prototype for ${opp.title}?
7. Professional Signature with real contact info (strictly in ${lang.name}):
   ${lang.sender}
   ${lang.title} - ${lang.company}
   Email: ${USER_PROFILE.email}
   WhatsApp: ${USER_PROFILE.whatsapp}

CRITICAL MANDATE - NO WEBSITE URLS:
- DO NOT INCLUDE ANY WEBSITE URL, LINK, OR DOMAIN ADDRESS ANYWHERE IN THE MESSAGE OR SIGNATURE (do NOT write urumsima.com or any website URL).
- Contact channels must strictly be limited to Email and WhatsApp.

OUTPUT FORMAT: Return STRICT JSON:
{
  "subject": "Clear, compelling subject line strictly in ${lang.name}",
  "body": "The complete, polished pitch message"
}`;

    const userPrompt = `Target Business Context:
- Name: ${opp.title}
- Detected Archetype / Niche: ${nicheInfo.niche}
- Core Product / Service Focus: ${nicheInfo.productFocus}
- Industry / Sector: ${category}
- Specific Labels / Keywords: ${categoryLabels.join(", ") || category}
- Location: ${location}
- Summary / Details: ${opp.summary || ""}
- Website Condition: ${websiteCondition} (${websiteUrl || "No website found"})
- Target Channel: ${channel}
- Target Language: ${lang.name} (code: ${lang.code})

MANDATORY:
Speak specifically about their real products/services (${nicheInfo.productFocus})! Mention how high quality and impressive their offerings are (just like praising a shoe shop's great shoes, materials, and designs). Offer the free live prototype tailored to those specific offerings!`;

    let parsedResult: { subject: string; body: string } | null = null;

    // 1. Primary: Gemini AI
    if (isGeminiConfigured()) {
      try {
        const ai = new GoogleGenAI();
        const model = getGeminiModel();
        const res = await ai.models.generateContent({
          model,
          contents: `${systemPrompt}\n\n${userPrompt}`,
          config: {
            responseMimeType: "application/json",
            temperature: 0.35,
          },
        });
        const text = res.text?.trim();
        if (text) parsedResult = JSON.parse(text);
      } catch (geminiErr: any) {
        logger.warn(`[BusinessOutreach] Gemini generation failed: ${geminiErr.message}. Trying Groq...`);
      }
    }

    // 2. Secondary: Groq AI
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
            temperature: 0.35,
          }),
          signal: AbortSignal.timeout(12000),
        });
        if (groqRes.ok) {
          const data = await groqRes.json();
          const content = data.choices?.[0]?.message?.content?.trim();
          if (content) parsedResult = JSON.parse(content);
        }
      } catch (groqErr: any) {
        logger.warn(`[BusinessOutreach] Groq fallback failed: ${groqErr.message}. Trying OpenAI...`);
      }
    }

    // 3. Tertiary: OpenAI ChatGPT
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
            temperature: 0.35,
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
      parsedResult = this.generateDeterministicBusinessPitch(opp, b, lang, websiteCondition, nicheInfo);
    }

    const subject = parsedResult.subject || `Idea for ${opp.title} - UrumSima`;
    const body = stripWebsiteUrls(parsedResult.body);

    // Check if auto-send via Email is enabled and recipient is an email address
    let outreachStatus: "SENT_AUTOMATICALLY" | "DRAFT_READY" = "DRAFT_READY";
    const autoSendEmail = process.env.AUTO_SEND_OUTREACH_EMAILS === "true";

    if (autoSendEmail && channel === "EMAIL" && targetEmail && targetEmail.includes("@") && emailClient.isConfigured()) {
      try {
        logger.info(`[BusinessOutreach] Auto-sending prototype pitch email to business: ${targetEmail} (${opp.title})...`);
        const sendResult = await emailClient.sendEmail({
          to: targetEmail,
          subject,
          text: body,
        });

        if (sendResult.success) {
          outreachStatus = "SENT_AUTOMATICALLY";
          logger.info(`[BusinessOutreach] Successfully dispatched email to ${targetEmail} (MessageId: ${sendResult.messageId})`);

          // Notify Parsa on WhatsApp that an email pitch was auto-sent
          const adminAlert = `🚀 *ایمیل پیشنهاد پیش‌نمایش به کسب‌وکار ارسال شد!*
━━━━━━━━━━━━━━━━━━━━
🏢 *نام کسب‌وکار:* ${opp.title}
📍 *موقعیت:* ${opp.city || "—"}، ${opp.countryName || "جهانی"}
📧 *ایمیل مخاطب:* ${targetEmail}
📋 *موضوع:* ${subject}

🌐 *وضعیت قبلی وب‌سایت:* ${hasWebsite ? `دارای وب‌سایت (${websiteUrl})` : "فاقد وب‌سایت"}
━━━━━━━━━━━━━━━━━━━━`;
          const adminPhone = (USER_PROFILE.whatsapp || "989001406844").replace(/[^0-9]/g, "");
          whatsappClient.sendTextMessage(adminPhone, adminAlert).catch(() => {});
        } else {
          logger.warn(`[BusinessOutreach] Failed to auto-send email to ${targetEmail}: ${sendResult.error}`);
        }
      } catch (sendErr: any) {
        logger.error(`[BusinessOutreach] Exception auto-sending email: ${sendErr.message}`);
      }
    }

    // If channel is WhatsApp or has phone, dispatch 1-click WhatsApp alert to Parsa
    if (channel === "WHATSAPP" && targetPhone) {
      const cleanPhone = targetPhone.replace(/[^0-9]/g, "");
      const encodedPitch = encodeURIComponent(body);
      const waLink = `https://wa.me/${cleanPhone}?text=${encodedPitch}`;

      const waAlert = `💼 *فرصت کسب‌وکار جدید - آماده ارسال پیام:*
━━━━━━━━━━━━━━━━━━━━
🏢 *کسب‌وکار:* ${opp.title}
📍 *موقعیت:* ${opp.city || "—"}، ${opp.countryName || "جهانی"}
📞 *شماره تماس:* +${cleanPhone}
🌐 *وضعیت:* ${hasWebsite ? "وب‌سایت ضعیف (نیازمند ارتقا)" : "فاقد وب‌سایت"}

💬 *متن پیشنهاد (${lang.name}):*
"${body.slice(0, 320)}..."

📲 *ارسال با ۱ کلیک به کارفرما در واتساپ:*
${waLink}
━━━━━━━━━━━━━━━━━━━━`;
      const adminPhone = (USER_PROFILE.whatsapp || "989001406844").replace(/[^0-9]/g, "");
      whatsappClient.sendTextMessage(adminPhone, waAlert).catch(() => {});
    }

    // Persist to database in prisma.outreachDraft
    const draftStatus = outreachStatus === "SENT_AUTOMATICALLY" ? "SENT_MANUALLY" : "DRAFT";
    const existingDraft = await prisma.outreachDraft.findFirst({
      where: { opportunityId: opp.id },
      orderBy: { createdAt: "desc" },
    });

    let draftId: string;
    if (existingDraft) {
      const updated = await prisma.outreachDraft.update({
        where: { id: existingDraft.id },
        data: {
          channel,
          language: lang.code,
          subject,
          body,
          status: draftStatus as any,
          generatedBy: "BUSINESS_OUTREACH_ENGINE",
        },
      });
      draftId = updated.id;
    } else {
      const created = await prisma.outreachDraft.create({
        data: {
          opportunity: { connect: { id: opp.id } },
          channel,
          language: lang.code,
          subject,
          body,
          status: draftStatus as any,
          generatedBy: "BUSINESS_OUTREACH_ENGINE",
        },
      });
      draftId = created.id;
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
      channel,
      languageCode: lang.code,
      languageName: lang.name,
      recipientContact,
      subject,
      body,
      outreachStatus,
    };
  }

  /**
   * Deterministic high-converting templates for business prototype offers
   * Deeply personalized to the detected business niche & products/services!
   */
  private generateDeterministicBusinessPitch(
    opp: any,
    b: any,
    lang: BusinessTargetLanguage,
    websiteCondition: string,
    nicheInfo?: BusinessNicheInfo
  ): { subject: string; body: string } {
    const city = opp.city || (lang.code === "fa" ? "منطقه شما" : "your area");
    const niche =
      nicheInfo ||
      detectBusinessNiche({
        title: opp.title,
        industryKey: b?.industryKey,
        businessType: b?.businessType,
        categoryLabels: b?.categoryLabels,
        summary: opp.summary,
      });

    const getPraise = (code: string) => niche.praise[code] || niche.praise.en;
    const getPrototype = (code: string) => niche.prototype[code] || niche.prototype.en;

    // 1. Persian (فارسی)
    if (lang.code === "fa") {
      const subject = `پیشنهاد طراحی نمونه اولیه وب‌سایت برای ${opp.title} - شرکت اروم‌سیما`;
      const body = `با سلام و احترام خدمت مدیریت محترم ${opp.title}،

اینجانب پارسا رحمانی، مدیر فنی شرکت فناوری و توسعه نرم‌افزار اروم‌سیما (UrumSima) هستم.

طی بررسی فعالیت‌های تجاری در شهر ${city}، با محصولات و خدمات مجموعه ${opp.title} آشنا شدم.
${getPraise("fa")}

${
  websiteCondition === "HAS_NO_WEBSITE"
    ? `متوجه شدم که در حال حاضر وب‌سایت رسمی و مستقلی برای مجموعه شما ثبت نشده است. داشتن یک وب‌سایت مدرن و پرسرعت می‌تواند به عنوان یک شعبه آنلاین ۲۴ ساعته عمل کرده و کیفیت خدمات و محصولات شما را به هزاران مشتری جدید معرفی کند.`
    : `وب‌سایت فعلی شما را بررسی کردم؛ ارتقای رابط کاربری، افزایش چشمگیر سرعت موبایل و مدرن‌سازی ساختار آن می‌تواند بازدیدکنندگان را به مشتریان قطعی و وفادار تبدیل کند.`
}

پیشنهاد اختصاصی من برای شما:
من می‌توانم ${getPrototype("fa")} را به صورت کاملاً رایگان به عنوان «پیش‌نمایش و نمونه اولیه زنده» برای ${opp.title} طراحی و پیاده‌سازی کنم. شما می‌توانید این نمونه اولیه را مشاهده فرمایید و چنانچه کاملاً مطابق سلیقه و استانداردهای شما بود، پروژه را با هم نهایی و فعال کنیم.

آیا مایل هستید یک نمونه اولیه رایگان و اختصاصی برای کسب‌وکارتان آماده و ارسال کنم؟

با احترام فراوان،
پارسا رحمانی
مدیر فنی - شرکت فناوری و توسعه نرم‌افزار اروم‌سیما (UrumSima)
📧 ایمیل: ${USER_PROFILE.email}
💬 واتساپ: ${USER_PROFILE.whatsapp}
✈️ تلگرام: ${USER_PROFILE.telegram || ""}`;
      return { subject, body };
    }

    // 2. German (Deutsch)
    if (lang.code === "de") {
      const subject = `Kostenloser Website-Prototyp für ${opp.title} - UrumSima`;
      const body = `Sehr geehrte Damen und Herren bei ${opp.title},

mein Name ist Parsa Rahmani, technischer Leiter bei der Software- und Webagentur UrumSima Technologies.

Im Rahmen unserer Marktbeobachtung in ${city} ist uns Ihr Unternehmen ${opp.title} besonders positiv aufgefallen.
${getPraise("de")}

${
  websiteCondition === "HAS_NO_WEBSITE"
    ? `Dabei haben wir bemerkt, dass Sie derzeit noch über keine dedizierte, moderne Website verfügen. Ein moderner digitaler Auftritt eröffnet Ihnen erhebliche Vorteile bei der Neukundengewinnung und stärkt das Vertrauen neuer Interessenten nachhaltig.`
    : `Wir haben Ihren aktuellen Internetauftritt analysiert. Eine gezielte Modernisierung des Designs, schnellere Ladezeiten auf Smartphones und eine optimierte Benutzerführung können Ihre Kundenanfragen messbar steigern.`
}

Unser konkreter Vorschlag für Sie:
Wir erstellen für ${opp.title} unverbindlich und vollkommen kostenfrei ${getPrototype("de")}. Sie können sich den Entwurf in aller Ruhe ansehen. Nur wenn er Ihren Vorstellungen voll und ganz entspricht, stimmen wir die finale Umsetzung gemeinsam ab.

Wären Sie an einem unverbindlichen, kostenfreien Prototyp-Entwurf für Ihr Unternehmen interessiert?

Mit freundlichen Grüßen,
Parsa Rahmani
Technischer Leiter - UrumSima Technologies
📧 E-Mail: ${USER_PROFILE.email}
💬 WhatsApp / Tel: ${USER_PROFILE.whatsapp}
✈️ Telegram: ${USER_PROFILE.telegram || ""}`;
      return { subject, body };
    }

    // 3. Spanish (Español)
    if (lang.code === "es") {
      const subject = `Propuesta de prototipo web inicial para ${opp.title} - UrumSima`;
      const body = `Estimado equipo de ${opp.title},

Mi nombre es Parsa Rahmani, Director Técnico en UrumSima Technologies.

Analizamos su negocio en ${city} y quedamos gratamente impresionados con sus servicios y productos.
${getPraise("es")}

${
  websiteCondition === "HAS_NO_WEBSITE"
    ? `Notamos que actualmente no cuentan con un sitio web moderno y optimizado. Una presencia digital atractiva y rápida actúa como un escaparate 24/7 que capta nuevos clientes y genera máxima confianza.`
    : `Revisamos su sitio web actual y encontramos excelentes oportunidades para acelerar su velocidad en móviles, renovar la imagen visual y multiplicar las conversiones de clientes.`
}

Nuestra propuesta especial:
Podemos diseñar ${getPrototype("es")} de manera totalmente GRATUITA y sin compromiso para ${opp.title}. Podrán evaluarlo y, si es de su agrado y supera sus expectativas, completamos el proyecto juntos.

¿Le gustaría que preparemos un prototipo inicial gratuito para su empresa?

Atentamente,
Parsa Rahmani
Director Técnico - UrumSima Technologies
✉️ Correo: ${USER_PROFILE.email}
💬 WhatsApp / Tel: ${USER_PROFILE.whatsapp}
✈️ Telegram: ${USER_PROFILE.telegram || ""}`;
      return { subject, body };
    }

    // 4. French (Français)
    if (lang.code === "fr") {
      const subject = `Proposition de prototype web initial pour ${opp.title} - UrumSima`;
      const body = `Bonjour à toute l'équipe de ${opp.title},

Je m'appelle Parsa Rahmani, Directeur Technique chez UrumSima Technologies.

En observant l'activité à ${city}, nous avons particulièrement apprécié l'excellence de votre entreprise.
${getPraise("fr")}

${
  websiteCondition === "HAS_NO_WEBSITE"
    ? `Nous avons constaté que vous ne disposez pas encore d'un site web dédié moderne. Une vitrine numérique moderne et rapide vous permettrait d'attirer continuellement de nouveaux clients et de valoriser votre savoir-faire.`
    : `Nous avons analysé votre site web actuel : une refonte visuelle moderne et une accélération des performances mobiles permettraient d'augmenter significativement vos prises de contact.`
}

Notre proposition :
Nous pouvons concevoir ${getPrototype("fr")} pour ${opp.title} tout à fait GRATUITEMENT et sans engagement. Vous pourrez découvrir le rendu, et si le concept vous séduit, nous pourrons concrétiser le projet ensemble.

Seriez-vous intéressé par un premier aperçu gratuit pour votre établissement ?

Bien cordialement,
Parsa Rahmani
Directeur Technique - UrumSima Technologies
✉️ Email : ${USER_PROFILE.email}
💬 WhatsApp / Tél : ${USER_PROFILE.whatsapp}
✈️ Telegram : ${USER_PROFILE.telegram || ""}`;
      return { subject, body };
    }

    // 5. Portuguese (Português)
    if (lang.code === "pt") {
      const subject = `Proposta de protótipo web exclusivo para ${opp.title} - UrumSima`;
      const body = `Olá a toda a equipe da ${opp.title},

Meu nome é Parsa Rahmani, Diretor Técnico na UrumSima Technologies.

Acompanhando as empresas de destaque em ${city}, ficamos muito bem impressionados com o padrão dos seus serviços e produtos.
${getPraise("pt")}

${
  websiteCondition === "HAS_NO_WEBSITE"
    ? `Notamos que vocês ainda não possuem um website oficial e moderno. Ter um site próprio de alta performance funciona como uma vitrine digital 24 horas por dia, atraindo novos clientes e fortalecendo sua marca no mercado.`
    : `Analisamos o seu website atual e identificamos oportunidades excelentes de modernização visual e otimização para dispositivos móveis para converter mais visitantes em clientes.`
}

Nossa proposta de valor:
Podemos desenvolver ${getPrototype("pt")} para a ${opp.title} de forma 100% GRATUITA e sem qualquer compromisso. Vocês poderão testar a navegação e, se gostarem do resultado, finalizamos o projeto juntos.

Gostariam de receber essa demonstração inicial gratuita desenvolvida sob medida para a ${opp.title}?

Atenciosamente,
Parsa Rahmani
Diretor Técnico - UrumSima Technologies
✉️ E-mail: ${USER_PROFILE.email}
💬 WhatsApp / Tel: ${USER_PROFILE.whatsapp}
✈️ Telegram: ${USER_PROFILE.telegram || ""}`;
      return { subject, body };
    }

    // 6. Russian (Русский)
    if (lang.code === "ru") {
      const subject = `Предложение по разработке бесплатного прототипа сайта для ${opp.title} - UrumSima`;
      const body = `Здравствуйте, уважаемая команда ${opp.title}!

Меня зовут Парса Рахмани, я технический директор компании UrumSima Technologies.

Изучая деятельность предприятий в ${city}, мы обратили внимание на высокое качество вашей работы и продукции.
${getPraise("ru")}

${
  websiteCondition === "HAS_NO_WEBSITE"
    ? `Мы заметили, что в настоящее время у вас нет современного официального веб-сайта. Собственный быстрый сайт станет круглосуточной витриной для привлечения новых клиентов и укрепления доверия к вашему бренду.`
    : `Мы проанализировали ваш текущий сайт: обновление дизайна и ускорение мобильной версии помогут привлечь еще больше клиентов.`
}

Наше предложение:
Мы готовы полностью БЕСПЛАТНО и без каких-либо обязательств разработать для ${opp.title} ${getPrototype("ru")}. Вы сможете оценить результат в действии, и если концепт вам понравится, мы обсудим дальнейшее сотрудничество.

Было бы вам интересно увидеть бесплатный концепт-прототип для вашей компании?

С уважением,
Парса Рахмани
Технический директор - UrumSima Technologies
✉️ Эл. почта: ${USER_PROFILE.email}
💬 WhatsApp / Тел: ${USER_PROFILE.whatsapp}
✈️ Telegram: ${USER_PROFILE.telegram || ""}`;
      return { subject, body };
    }

    // 7. Arabic (العربية)
    if (lang.code === "ar") {
      const subject = `عرض تصميم نموذج أولي مجاني لموقع ${opp.title} - شركة أوروم سيما`;
      const body = `تحية طيبة لإدارة وفريق عمل ${opp.title}،

أنا پارسا رحماني، المدير التقني في شركة أوروم سيما للبرمجيات والحلول الرقمية (UrumSima Technologies).

خلال متابعتنا للأنشطة التجارية في ${city}، لفت انتباهنا المستوى الرفيع لخدماتكم ومنتجاتكم.
${getPraise("ar")}

${
  websiteCondition === "HAS_NO_WEBSITE"
    ? `وقد لاحظنا عدم توفر موقع إلكتروني رسمي وحديث يمثل منشأتكم حالياً. إن امتلاك موقع عصري وسريع يعمل كواجهة رقمية على مدار الساعة يجلب لكم عملاء جدد ويعزز ثقة المتعاملين.`
    : `راجعنا موقعكم الحالي ووجدنا فرصاً ممتازة لتحسين سرعة التصفح وتحديث التصميم لتحويل الزوار إلى عملاء دائمين.`
}

عرضنا الخاص لكم:
يسرني أن أقترح تصميم ${getPrototype("ar")} كنموذج أولي تفاعلي مجاناً وبدون أي التزام من طرفكم. يمكنكم الاطلاع على التصميم، وإذا نال إعجابكم نناقش إطلاقه معاً.

هل تودون الاطلاع على نموذج تجريبي مجاني مصمم خصيصاً لمنشأتكم؟

مع خالص التقدير،
پارسا رحماني
المدير التقني - UrumSima Technologies
✉️ البريد الإلكتروني: ${USER_PROFILE.email}
💬 واتساب: ${USER_PROFILE.whatsapp}
✈️ تلغرام: ${USER_PROFILE.telegram || ""}`;
      return { subject, body };
    }

    // 8. Turkish (Türkçe)
    if (lang.code === "tr") {
      const subject = `${opp.title} için ücretsiz web sitesi ön izleme prototipi - UrumSima`;
      const body = `Merhaba ${opp.title} yetkilileri,

Ben Parsa Rahmani, UrumSima Technologies yazılım şirketinde Teknik Lider olarak görev yapıyorum.

${city} bölgesindeki ticari faaliyetleri incelerken, firmanızın sunduğu kaliteli hizmetler ve ürünler dikkatimizi çekti.
${getPraise("tr")}

${
  websiteCondition === "HAS_NO_WEBSITE"
    ? `Şu anda işletmenize ait özel ve modern bir web sitesinin bulunmadığını fark ettik. Hızlı ve şık bir web sitesi, 7/24 açık bir vitrin görevi görerek yeni müşteriler kazanmanızı sağlar.`
    : `Mevcut web sitenizi inceledik; mobil hızın artırılması ve modern bir tasarıma geçilmesi müşteri dönüşüm oranlarınızı ciddi ölçüde yükseltecektir.`
}

Size özel değer teklifimiz:
${opp.title} için tamamen ÜCRETSİZ ve hiçbir bağlayıcılığı olmayan ${getPrototype("tr")} tasarlayabiliriz. Tasarımı inceleyebilir, tam olarak beğeninize uygun olursa projeyi birlikte tamamlayabiliriz.

İşletmeniz için hazırlayacağımız ücretsiz demo prototipini görmek ister misiniz?

Saygılarımla,
Parsa Rahmani
Teknik Lider - UrumSima Technologies
✉️ E-posta: ${USER_PROFILE.email}
💬 WhatsApp / Tel: ${USER_PROFILE.whatsapp}
✈️ Telegram: ${USER_PROFILE.telegram || ""}`;
      return { subject, body };
    }

    // 9. Italian (Italiano)
    if (lang.code === "it") {
      const subject = `Proposta prototipo web iniziale per ${opp.title} - UrumSima`;
      const body = `Gentile team di ${opp.title},

Mi chiamo Parsa Rahmani, Direttore Tecnico presso UrumSima Technologies.

Nell'ambito delle nostre ricerche sulle attività di rilievo a ${city}, abbiamo particolarmente apprezzato i vostri prodotti e servizi.
${getPraise("it")}

${
  websiteCondition === "HAS_NO_WEBSITE"
    ? `Abbiamo notato che attualmente non disponete di un sito web ufficiale moderno. Un sito veloce e su misura rappresenta una vetrina digitale aperta 24/7 capace di attrarre nuovi clienti.`
    : `Abbiamo esaminato il vostro attuale sito: una modernizzazione visiva e una maggiore velocità su dispositivi mobili permetteranno di incrementare notevolmente le conversioni.`
}

La nostra proposta:
Possiamo sviluppare ${getPrototype("it")} per ${opp.title} in modo completamente GRATUITO e senza impegno. Potrete visionare il prototipo e, solo se soddisferà pienamente le vostre aspettative, finalizzeremo il progetto insieme.

Gradireste ricevere una prima dimostrazione gratuita su misura per la vostra attività?

Cordiali saluti,
Parsa Rahmani
Direttore Tecnico - UrumSima Technologies
✉️ Email: ${USER_PROFILE.email}
💬 WhatsApp / Tel: ${USER_PROFILE.whatsapp}
✈️ Telegram: ${USER_PROFILE.telegram || ""}`;
      return { subject, body };
    }

    // 10. Dutch (Nederlands)
    if (lang.code === "nl") {
      const subject = `Voorstel voor gratis webprototype voor ${opp.title} - UrumSima`;
      const body = `Beste team van ${opp.title},

Mijn naam is Parsa Rahmani, Technisch Directeur bij UrumSima Technologies.

Tijdens onze marktverkenning in ${city} viel uw onderneming ${opp.title} ons bijzonder positief op.
${getPraise("nl")}

${
  websiteCondition === "HAS_NO_WEBSITE"
    ? `We merkten op dat u momenteel nog niet over een moderne website beschikt. Een op maat gemaakte, snelle website fungeert als een 24/7 digitaal uithangbord dat uw lokale naamsbekendheid en klantenaanwas vergroot.`
    : `We hebben uw huidige website bekeken: het moderniseren van de gebruikersinterface en optimaliseren van mobiele snelheden kan uw conversies meetbaar verhogen.`
}

Ons voorstel voor u:
Wij maken voor ${opp.title} geheel vrijblijvend en 100% GRATIS ${getPrototype("nl")}. U kunt het interactieve concept bekijken, en alleen als het u bevalt stemmen we de definitieve lancering gezamenlijk af.

Zou u een gratis, vrijblijvend conceptprototype voor uw bedrijf willen zien?

Met vriendelijke groet,
Parsa Rahmani
Technisch Directeur - UrumSima Technologies
✉️ E-mail: ${USER_PROFILE.email}
💬 WhatsApp / Tel: ${USER_PROFILE.whatsapp}
✈️ Telegram: ${USER_PROFILE.telegram || ""}`;
      return { subject, body };
    }

    // 11. English Default
    const subject = `Bespoke web prototype proposal for ${opp.title} - UrumSima`;
    const body = `Hello to the team at ${opp.title},

My name is Parsa Rahmani, Technical Lead and Senior Software Engineer at UrumSima Technologies.

While researching outstanding businesses in ${city}, we came across ${opp.title} and were genuinely impressed by your quality and craftsmanship.
${getPraise("en")}

${
  websiteCondition === "HAS_NO_WEBSITE"
    ? `We noticed that you currently do not have an official, modern website. Having a bespoke, high-performance website serves as a 24/7 digital storefront, helping you showcase your quality offerings, acquire more clients in ${city}, and establish market authority.`
    : `We took a close look at your current website and identified practical design and speed optimizations that could significantly enhance user experience and convert more visitors into paying customers.`
}

Our Value Offer For You:
I can design and develop ${getPrototype("en")} completely FREE of charge, with zero obligation for ${opp.title}. You can review the interactive preview, and if you love the design and feel it elevates your business, we can finalize and launch it together.

Would you be open to seeing a free initial concept preview designed specifically for ${opp.title}?

Best regards,
Parsa Rahmani
Technical Lead - UrumSima Technologies
✉️ Email: ${USER_PROFILE.email}
💬 WhatsApp / Phone: ${USER_PROFILE.whatsapp}
✈️ Telegram: ${USER_PROFILE.telegram || ""}`;
    return { subject, body };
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

    // Systematically query businesses that have contacts and have not yet received an outreach
    const candidates = await prisma.opportunity.findMany({
      where: {
        type: "BUSINESS_LEAD",
        isDoNotContact: false,
        status: { notIn: ["DO_NOT_CONTACT", "CONTACTED_MANUALLY", "REPLIED", "OUTREACH_DRAFT_READY"] },
        outreachDrafts: {
          none: {
            status: { in: ["SENT_MANUALLY", "REPLIED"] },
          },
        },
        OR: [
          { businessLead: { email: { not: null } } },
          { contacts: { some: { type: "EMAIL" } } },
          { businessLead: { phone: { not: null } } },
          { businessLead: { whatsappPhone: { not: null } } },
          { contacts: { some: { type: { in: ["PHONE", "WHATSAPP"] } } } },
        ],
      },
      include: {
        businessLead: true,
        contacts: true,
      },
      take: limit,
      // Order by scoreOverall desc (top-qualified first), then by createdAt asc (processing all existing historical leads)
      orderBy: [
        { scoreOverall: "desc" },
        { createdAt: "asc" },
      ],
    });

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
