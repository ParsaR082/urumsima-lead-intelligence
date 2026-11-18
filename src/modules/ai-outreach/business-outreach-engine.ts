import prisma from "@/lib/db/prisma";
import logger from "@/lib/logger";
import { USER_PROFILE } from "@/config/user-profile";
import { emailClient } from "@/lib/email/email-client";
import { whatsappClient } from "@/modules/project-discovery/notifications/whatsapp-client";
import { GoogleGenAI } from "@google/genai";
import { getGeminiModel, isGeminiConfigured } from "@/modules/ai-scoring/gemini-service";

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

MANDATORY MESSAGE FLOW & STRATEGY:
1. Warm, respectful, human greeting addressed to ${opp.title}.
2. Introduction: Introduce yourself as ${lang.sender}, representing the software and digital solutions company ${lang.company}.
3. Sincere Admiration: State that you analyzed their business (${opp.title}) in ${location} and saw the great value and reputation of their work in ${category}.
4. Specific Digital Opportunity:
${
  websiteCondition === "HAS_NO_WEBSITE"
    ? `   - Mention that you noticed they currently do not have a dedicated modern website. A bespoke, fast website will act as a 24/7 digital storefront, bring them more local customers in ${location}, and elevate their brand credibility.`
    : `   - Mention that you reviewed their current website (${websiteUrl}) and identified practical opportunities to improve mobile speed, modern UI design, and customer conversion rates to help them generate significantly more sales.`
}
5. THE IRRESISTIBLE VALUE PROPOSITION (FREE INITIAL PROTOTYPE):
   - Explicitly offer: "I can design and build an initial live interactive prototype / preview of your new website completely for FREE, with zero commitment. If you like it and it fits your taste, we can discuss finalizing and launching it together."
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

    const userPrompt = `Target Business:
- Name: ${opp.title}
- Industry/Sector: ${category}
- Location: ${location}
- Website Condition: ${websiteCondition} (${websiteUrl || "No website found"})
- Target Channel: ${channel}
- Target Language: ${lang.name} (code: ${lang.code})`;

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
      parsedResult = this.generateDeterministicBusinessPitch(opp, b, lang, websiteCondition);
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
   */
  private generateDeterministicBusinessPitch(
    opp: any,
    b: any,
    lang: BusinessTargetLanguage,
    websiteCondition: string
  ): { subject: string; body: string } {
    const city = opp.city || "منطقه شما";

    if (lang.code === "fa") {
      const subject = `پیشنهاد طراحی نمونه اولیه وب‌سایت برای ${opp.title} - شرکت اروم‌سیما`;
      const body = `با سلام و احترام خدمت مدیریت محترم ${opp.title}،

اینجانب پارسا رحمانی، مدیر فنی شرکت فناوری و توسعه نرم‌افزار اروم‌سیما (UrumSima) هستم.

طی بررسی و پایش فعالیت‌های تجاری در شهر ${city}، با کسب‌وکار و خدمات ارزشمند ${opp.title} آشنا شدم و کیفیت کار شما را بسیار تحسین می‌کنم.

${
  websiteCondition === "HAS_NO_WEBSITE"
    ? `متوجه شدم که در حال حاضر وب‌سایت رسمی و مستقلی برای مجموعه شما ثبت نشده است. داشتن یک وب‌سایت مدرن، پرسرعت و واکنش‌گرا می‌تواند به عنوان یک شعبه آنلاین ۲۴ ساعته عمل کند، خدمات شما را به هزاران مشتری جدید معرفی کرده و اعتماد مراجعین را دوچندان کند.`
    : `وب‌سایت فعلی شما را بررسی کردم؛ ارتقای رابط کاربری، افزایش چشمگیر سرعت موبایل و مدرن‌سازی ساختار آن می‌تواند بازدیدکنندگان را به مشتریان قطعی و وفادار تبدیل کند.`
}

پیشنهاد اختصاصی من برای شما:
من می‌توانم یک «پیش‌نمایش و نمونه اولیه زنده» از وب‌سایت جدید اختصاصی ${opp.title} را به صورت کاملاً رایگان برای شما طراحی و پیاده‌سازی کنم. شما می‌توانید این نمونه اولیه را مشاهده فرمایید و چنانچه کاملاً مطابق سلیقه و استانداردهای شما بود، پروژه را با هم نهایی و فعال کنیم.

آیا مایل هستید یک نمونه اولیه رایگان و اختصاصی برای کسب‌وکارتان آماده و ارسال کنم؟

با احترام فراوان،
پارسا رحمانی
مدیر فنی - شرکت اروم‌سیما (UrumSima)
📧 ایمیل: ${USER_PROFILE.email}
💬 واتساپ: ${USER_PROFILE.whatsapp}
✈️ تلگرام: ${USER_PROFILE.telegram || ""}`;
      return { subject, body };
    }

    if (lang.code === "de") {
      const subject = `Kostenloser Website-Prototyp für ${opp.title} - UrumSima`;
      const body = `Sehr geehrte Damen und Herren bei ${opp.title},

mein Name ist Parsa Rahmani, technischer Leiter bei der Software- und Webagentur UrumSima Technologies.

Im Rahmen unserer Marktbeobachtung in ${city} ist uns Ihr Unternehmen und Ihre hervorragende Arbeit in Ihrer Branche besonders positiv aufgefallen.

${
  websiteCondition === "HAS_NO_WEBSITE"
    ? `Dabei haben wir bemerkt, dass Sie derzeit noch über keine dedizierte, moderne Website verfügen. Ein moderner digitaler Auftritt eröffnet Ihnen erhebliche Vorteile bei der Neukundengewinnung und stärkt das Vertrauen neuer Interessenten nachhaltig.`
    : `Wir haben Ihren aktuellen Internetauftritt analysiert. Eine gezielte Modernisierung des Designs, schnellere Ladezeiten auf Smartphones und eine optimierte Benutzerführung können Ihre Kundenanfragen messbar steigern.`
}

Unser konkreter Vorschlag für Sie:
Wir erstellen für ${opp.title} unverbindlich und vollkommen kostenfrei einen ersten interaktiven Website-Prototyp. Sie können sich den Entwurf in aller Ruhe ansehen. Nur wenn er Ihren Vorstellungen voll und ganz entspricht, stimmen wir die finale Umsetzung gemeinsam ab.

Wären Sie an einem unverbindlichen, kostenfreien Prototyp-Entwurf für Ihr Unternehmen interessiert?

Mit freundlichen Grüßen,
Parsa Rahmani
Technischer Leiter - UrumSima Technologies
📧 E-Mail: ${USER_PROFILE.email}
💬 WhatsApp / Tel: ${USER_PROFILE.whatsapp}
✈️ Telegram: ${USER_PROFILE.telegram || ""}`;
      return { subject, body };
    }

    if (lang.code === "es") {
      const subject = `Propuesta de prototipo web inicial para ${opp.title} - UrumSima`;
      const body = `Estimado equipo de ${opp.title},

Mi nombre es Parsa Rahmani, Director Técnico en UrumSima Technologies.

Analizamos su negocio en ${city} y quedamos gratamente impresionados con la calidad y reputación de sus servicios.

${
  websiteCondition === "HAS_NO_WEBSITE"
    ? `Notamos que actualmente no cuentan con un sitio web moderno y optimizado. Una presencia digital atractiva y rápida actúa como un escaparate 24/7 que capta nuevos clientes y genera máxima confianza.`
    : `Revisamos su sitio web actual y encontramos excelentes oportunidades para acelerar su velocidad en móviles, renovar la imagen visual y multiplicar las conversiones de clientes.`
}

Nuestra propuesta especial:
Podemos diseñar un primer prototipo interactivo en vivo de su nuevo sitio web de manera totalmente GRATUITA y sin compromiso. Podrán evaluarlo y, si es de su agrado و supera sus expectativas, completamos el proyecto juntos.

¿Le gustaría que preparemos un prototipo inicial gratuito para su empresa?

Atentamente,
Parsa Rahmani
Director Técnico - UrumSima Technologies
✉️ Correo: ${USER_PROFILE.email}
💬 WhatsApp / Tel: ${USER_PROFILE.whatsapp}
✈️ Telegram: ${USER_PROFILE.telegram || ""}`;
      return { subject, body };
    }

    if (lang.code === "fr") {
      const subject = `Proposition de prototype web initial pour ${opp.title} - UrumSima`;
      const body = `Bonjour à toute l'équipe de ${opp.title},

Je m'appelle Parsa Rahmani, Directeur Technique chez UrumSima Technologies.

En observant l'activité commerciale à ${city}, nous avons particulièrement apprécié la réputation et le sérieux de votre entreprise.

${
  websiteCondition === "HAS_NO_WEBSITE"
    ? `Nous avons constaté que vous ne disposez pas encore d'un site web dédié moderne. Une vitrine numérique moderne et rapide vous permettrait d'attirer continuellement de nouveaux clients et de valoriser votre savoir-faire.`
    : `Nous avons analysé votre site web actuel : une refonte visuelle moderne et une accélération des performances mobiles permettraient d'augmenter significativement vos prises de contact.`
}

Notre proposition :
Nous pouvons concevoir un premier prototype interactif pour votre entreprise tout à fait GRATUITEMENT et sans engagement. Vous pourrez découvrir le rendu, et si le concept vous séduit, nous pourrons concrétiser le projet ensemble.

Seriez-vous intéressé par un premier aperçu gratuit pour votre établissement ?

Bien cordialement,
Parsa Rahmani
Directeur Technique - UrumSima Technologies
✉️ Email : ${USER_PROFILE.email}
💬 WhatsApp / Tél : ${USER_PROFILE.whatsapp}
✈️ Telegram : ${USER_PROFILE.telegram || ""}`;
      return { subject, body };
    }

    if (lang.code === "pt") {
      const subject = `Proposta de protótipo web exclusivo para ${opp.title} - UrumSima`;
      const body = `Olá a toda a equipe da ${opp.title},

Meu nome é Parsa Rahmani, Diretor Técnico na UrumSima Technologies.

Acompanhando o mercado e as empresas de destaque em ${city}, ficamos muito bem impressionados com a reputação e os serviços da ${opp.title}.

${
  websiteCondition === "HAS_NO_WEBSITE"
    ? `Notamos que vocês ainda não possuem um website oficial e moderno. Ter um site próprio de alta performance funciona como uma vitrine digital 24 horas por dia, atraindo novos clientes e fortalecendo sua marca no mercado.`
    : `Analisamos o seu website atual e identificamos oportunidades excelentes de modernização visual e otimização para dispositivos móveis para converter mais visitantes em clientes.`
}

Nossa proposta de valor:
Podemos desenvolver uma prévia interativa do novo site da sua empresa de forma 100% GRATUITA e sem qualquer compromisso. Vocês poderão testar a navegação e, se gostarem do resultado, finalizamos o projeto juntos.

Gostariam de receber essa demonstração inicial gratuita desenvolvida sob medida para a ${opp.title}?

Atenciosamente,
Parsa Rahmani
Diretor Técnico - UrumSima Technologies
✉️ E-mail: ${USER_PROFILE.email}
💬 WhatsApp / Tel: ${USER_PROFILE.whatsapp}
✈️ Telegram: ${USER_PROFILE.telegram || ""}`;
      return { subject, body };
    }

    // English Default
    const subject = `Bespoke web prototype proposal for ${opp.title} - UrumSima`;
    const body = `Hello to the team at ${opp.title},

My name is Parsa Rahmani, Technical Lead and Senior Software Engineer at UrumSima Technologies.

While researching outstanding local businesses in ${city}, we came across ${opp.title} and were genuinely impressed by your presence and customer reputation.

${
  websiteCondition === "HAS_NO_WEBSITE"
    ? `We noticed that you currently do not have an official, modern website. Having a bespoke, high-performance website serves as a 24/7 digital storefront, helping you acquire more clients in ${city} and establishing market authority.`
    : `We took a close look at your current website and identified practical design and speed optimizations that could significantly enhance user experience and convert more visitors into paying customers.`
}

Our Value Offer For You:
I can design and develop an initial live preview prototype of your new website completely FREE of charge, with zero obligation. You can review the interactive preview, and if you love the design and feel it elevates your business, we can finalize and launch it together.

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
