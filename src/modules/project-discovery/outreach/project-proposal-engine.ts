import { GoogleGenAI } from "@google/genai";
import prisma from "@/lib/db/prisma";
import logger from "@/lib/logger";
import { getGeminiModel, isGeminiConfigured } from "@/modules/ai-scoring/gemini-service";
import { USER_PROFILE, UserPortfolioItem } from "@/config/user-profile";
import { emailClient } from "@/lib/email/email-client";

export interface GeneratedProjectProposal {
  draftId: string;
  opportunityId: string;
  channel: "EMAIL" | "WHATSAPP" | "TELEGRAM" | "CONTACT_FORM" | "REDDIT_DM" | "PROPOSAL";
  targetLanguage: string;
  targetLanguageName: string;
  recipientContact: string | null;
  subject: string;
  body: string;
  outreachStatus: "SENT_AUTOMATICALLY" | "DRAFT_READY";
}

export class ProjectProposalEngine {
  /**
   * Resolve target language and human-readable name based on listing language or country
   */
  resolveTargetLanguage(opp: any): { code: string; name: string } {
    const langCode = (opp.projectListing?.originalLanguage || opp.languageCodes?.[0] || "").toLowerCase();
    const country = (opp.countryCode || "").toUpperCase();

    if (country === "IR" || langCode === "fa" || /[\u0600-\u06FF]/.test(opp.title)) {
      return { code: "fa", name: "فارسی (Persian)" };
    }
    if (["DE", "AT", "CH"].includes(country) || langCode === "de") {
      return { code: "de", name: "Deutsch (German)" };
    }
    if (["FR", "BE"].includes(country) || langCode === "fr") {
      return { code: "fr", name: "Français (French)" };
    }
    if (["ES", "MX", "AR", "CO", "CL"].includes(country) || langCode === "es") {
      return { code: "es", name: "Español (Spanish)" };
    }
    if (["AE", "SA", "QA", "KW", "EG"].includes(country) || langCode === "ar") {
      return { code: "ar", name: "العربية (Arabic)" };
    }
    if (["RU", "BY", "KZ"].includes(country) || langCode === "ru") {
      return { code: "ru", name: "Русский (Russian)" };
    }

    return { code: "en", name: "English" };
  }

  /**
   * Determine the best outreach channel depending on extracted contacts and platform source
   */
  resolveOutreachChannel(opp: any): "EMAIL" | "WHATSAPP" | "TELEGRAM" | "CONTACT_FORM" | "REDDIT_DM" | "PROPOSAL" {
    const primaryMethod = opp.primaryContactMethod;
    const source = (opp.projectListing?.sourcePlatform || "").toLowerCase();

    if (primaryMethod === "EMAIL") return "EMAIL";
    if (primaryMethod === "WHATSAPP") return "WHATSAPP";
    if (primaryMethod === "TELEGRAM") return "TELEGRAM";
    if (primaryMethod === "WEBSITE_FORM") return "CONTACT_FORM";

    if (source.includes("reddit")) return "REDDIT_DM";
    if (source.includes("telegram") || source.includes("ponisha")) return "TELEGRAM";
    if (source.includes("ted") || source.includes("contracts")) return "PROPOSAL";

    return "EMAIL";
  }

  /**
   * Match 1-2 most relevant portfolio items based on required tech stack
   */
  matchRelevantPortfolio(skills: string[]): UserPortfolioItem[] {
    const skillsText = skills.join(" ").toLowerCase();

    const matches: UserPortfolioItem[] = [];
    if (/shopify|woocommerce|ecommerce|store|e-commerce|فروشگاه/i.test(skillsText)) {
      const match = USER_PROFILE.portfolioItems.find((p) => p.category === "ECOMMERCE");
      if (match) matches.push(match);
    }
    if (/react|next|frontend|typescript|vue|dashboard|سایت|پورتال|فرانت/i.test(skillsText)) {
      const match = USER_PROFILE.portfolioItems.find((p) => p.category === "NEXTJS_FULLSTACK");
      if (match) matches.push(match);
    }
    if (/node|python|django|laravel|php|api|backend|database|بک‌اند/i.test(skillsText)) {
      const match = USER_PROFILE.portfolioItems.find((p) => p.category === "BACKEND_API");
      if (match) matches.push(match);
    }
    if (/mobile|app|flutter|react native|ios|android|اپلیکیشن/i.test(skillsText)) {
      const match = USER_PROFILE.portfolioItems.find((p) => p.category === "MOBILE_APP");
      if (match) matches.push(match);
    }
    if (/design|ui|ux|figma|redesign|wordpress|webflow|رابط کاربری/i.test(skillsText)) {
      const match = USER_PROFILE.portfolioItems.find((p) => p.category === "CORPORATE_WEB");
      if (match) matches.push(match);
    }

    if (matches.length === 0) {
      matches.push(USER_PROFILE.portfolioItems[0], USER_PROFILE.portfolioItems[1]);
    }

    return matches.slice(0, 2);
  }

  /**
   * Generates a tailored, winning proposal for a qualified project
   */
  async generateProposal(opportunityId: string): Promise<GeneratedProjectProposal> {
    const opp = await prisma.opportunity.findUnique({
      where: { id: opportunityId },
      include: {
        projectListing: true,
        contacts: true,
      },
    });

    if (!opp) {
      throw new Error(`Opportunity with ID "${opportunityId}" not found`);
    }

    const prj = opp.projectListing;
    const lang = this.resolveTargetLanguage(opp);
    const channel = this.resolveOutreachChannel(opp);
    const skills: string[] = (prj?.requiredSkills as string[]) || [];
    const portfolioMatches = this.matchRelevantPortfolio(skills);

    const recipientContact = opp.primaryContactValue || opp.contacts?.[0]?.value || null;

    const senderName = USER_PROFILE.getName(lang.code);
    const companyName = USER_PROFILE.getCompanyName(lang.code);
    const professionalTitle = USER_PROFILE.getTitle(lang.code);
    const websiteUrl = USER_PROFILE.websiteUrl; // https://urumsima.com

    // Platform-specific formatting guidelines
    let platformGuidelines = "";
    switch (channel) {
      case "WHATSAPP":
      case "TELEGRAM":
        platformGuidelines = `
- Platform: Direct Messenger (${channel}).
- Language: 100% strictly in ${lang.name}. Zero foreign or mixed words.
- Tone: Friendly, highly professional, direct, and concise (100 - 150 words).
- Flow Sequence:
  1. Warm greeting and full introduction: "${senderName}" representing the software & tech company "${companyName}".
  2. Clear acceptance: State that you reviewed their project '${opp.title}' and on behalf of ${companyName}, accept the proposal with full readiness to deliver with top quality.
  3. Introduce and share company website link: ${websiteUrl}.
  4. Offer: State that if they are interested, we will gladly send over relevant live portfolio samples and case studies, or have a quick chat.
  5. Real signature (strictly in ${lang.name}):
     ${senderName} | ${companyName}
     WhatsApp: ${USER_PROFILE.whatsapp}
     Email: ${USER_PROFILE.email}
     Website: ${websiteUrl}`.trim();
        break;

      case "REDDIT_DM":
        platformGuidelines = `
- Platform: Reddit Direct Message / Forum message.
- Language: 100% strictly in ${lang.name}. Zero foreign or mixed words.
- Tone: Friendly developer-to-client, zero corporate fluff or sales buzzwords.
- Flow Sequence:
  1. Opening & introduction: "Hi! I am ${senderName} from ${companyName}."
  2. Acceptance: "Saw your post about '${opp.title}'. We reviewed your requirements and accept the proposal with full readiness to deliver this cleanly."
  3. Introduce website: "You can check our company & work standards at ${websiteUrl}."
  4. Portfolio offer: "If you're interested, I can share live portfolio demos and previous work directly related to your tech stack (${skills.join(", ") || "software development"})."
  5. Close: "Feel free to reply here, or on WhatsApp (${USER_PROFILE.whatsapp}) / Email (${USER_PROFILE.email})."`.trim();
        break;

      case "CONTACT_FORM":
        platformGuidelines = `
- Platform: Client Website Contact Form / RFP Ingestion Portal.
- Language: 100% strictly in ${lang.name}. Zero foreign or mixed words.
- Tone: Professional, structured, consultative (150 - 220 words).
- Flow Sequence:
  1. Formal greeting and full introduction of ${senderName} representing ${companyName}.
  2. Clear statement accepting the project '${opp.title}' and confirming full readiness for technical execution.
  3. Introduction and link to our official website: ${websiteUrl}.
  4. Offer to provide tailored live portfolio links, technical specs, or a quick consultation upon interest.
  5. Real contact signature (strictly in ${lang.name}): ${senderName}, ${companyName}, Email: ${USER_PROFILE.email}, Phone: ${USER_PROFILE.phone}, Website: ${websiteUrl}`.trim();
        break;

      case "EMAIL":
      case "PROPOSAL":
      default:
        platformGuidelines = `
- Platform: Direct Client Email / Formal Technical Proposal.
- Language: 100% strictly in ${lang.name}. Zero foreign or mixed words.
- Tone: High-caliber, polished, respectful, and persuasive (160 - 240 words).
- Flow Sequence:
  1. Compelling subject line strictly in ${lang.name}: (e.g. In English: "Project Acceptance & Technical Proposal: [Project Title] - UrumSima", In Persian: "پیشنهاد همکاری و پذیرش پروژه: [عنوان پروژه] - شرکت اروم‌سیما").
  2. Full introduction: Introduce ${senderName}, ${professionalTitle} representing ${companyName}.
  3. Acceptance & Readiness: Explicitly state that on behalf of ${companyName}, you reviewed the requirements for "${opp.title}", accept the project offer, and are fully ready to deliver it with highest software engineering quality, clean architecture, within timeline and budget.
  4. Company Website: Introduce our official company web presence (${websiteUrl}) and enterprise standards.
  5. Portfolio offer: Explicitly state that if they are interested, we will gladly provide relevant live demos, case studies, or arrange a brief introductory call.
  6. Professional signature with REAL contact details (strictly in ${lang.name}):
     Best regards,
     ${senderName}
     ${professionalTitle} - ${companyName}
     Website: ${websiteUrl}
     Email: ${USER_PROFILE.email}
     WhatsApp / Phone: ${USER_PROFILE.whatsapp}
     Telegram: ${USER_PROFILE.telegram || ""}`.trim();
        break;
    }

    const systemPrompt = `You are ${senderName}, ${professionalTitle} representing "${companyName}" (${websiteUrl}).
Your task is to write a winning, highly tailored, human-like proposal for this specific client request.

CRITICAL IDENTITY RULES:
- You represent the company "${companyName}" (${websiteUrl}).
- The lead engineer/representative is ${senderName}.
- Never use fake or generic placeholder names.
- Contact details: Email: ${USER_PROFILE.email}, WhatsApp: ${USER_PROFILE.whatsapp}, Website: ${websiteUrl}.
- Company website URL: ${websiteUrl}
- Relevant skills: ${skills.join(", ") || "Modern Web Development, Enterprise APIs & Software Architecture"}.

STRICT MONOLINGUAL MANDATE (ZERO FOREIGN SCRIPT OR WORDS):
- The listing language is ${lang.name} (code: ${lang.code}).
- You MUST write 100% EXCLUSIVELY in ${lang.name}.
- Under NO circumstance may you mix scripts or languages!
- If writing in English: Use STRICTLY English alphabet and English phrasing. NEVER include Persian (Farsi), Arabic, or any non-English script anywhere in the text or signature. The sender name is "${USER_PROFILE.nameEn}" and company is "${USER_PROFILE.companyNameEn}".
- If writing in Persian: Use STRICTLY Persian script. Never include English sentences in the body. The sender name is "${USER_PROFILE.nameFa}" and company is "${USER_PROFILE.companyNameFa} (UrumSima)".
- If writing in German: Use STRICTLY German.
- If writing in French: Use STRICTLY French.
- Every single character, greeting, explanation, call to action, and signature must be in ${lang.name}!

MANDATORY 4-STEP MESSAGE STRUCTURE (STRICTLY REQUIRED):
1. COMPLETE INTRODUCTION: Introduce ${companyName} and yourself (${senderName}, ${professionalTitle}).
2. ACCEPTANCE OF OFFER & READINESS: Explicitly state that on behalf of ${companyName}, you thoroughly reviewed their project requirements for "${opp.title}", accept the offer/proposal, and are fully ready to execute and deliver it with the highest quality, clean architecture, and on time within budget.
3. COMPANY WEBSITE PRESENTATION: Explicitly introduce and provide our official company website link (${websiteUrl}) so the client can review our background and engineering standards.
4. PORTFOLIO & NEXT STEPS OFFER: Explicitly state that if they are interested, you will gladly send over relevant live portfolio samples, past case studies, and demos, or schedule a quick chat to align on details.

GOAL: Win the project by convincing the client that ${companyName} is their best, most reliable, and highest-quality partner.
LANGUAGE: Write 100% fluently and natively in ${lang.name} (language code: ${lang.code}).

CRITICAL CONVERSION PRINCIPLES:
1. Tailor strictly to their specific project requirements: Mention their project details explicitly.
2. Value & Insight First: Show immediate technical grasp of their requirements (${skills.join(", ") || "modern web technologies"}).
3. Zero Clichés: Do not use robotic buzzwords ("cutting-edge", "game-changer", "delighted to bid"). Sound like an experienced, helpful senior engineering director.
4. Follow the Channel Guidelines below strictly:
${platformGuidelines}

OUTPUT FORMAT: Return STRICT JSON adhering to this schema:
{
  "subject": "Concise, compelling subject line strictly in ${lang.name}",
  "body": "The complete, formatted proposal message ready to deliver to the client"
}`;

    const userPrompt = `Project Details:
- Title: ${opp.title}
- Source: ${prj?.sourcePlatform || "Public listing"}
- Client Name/Location: ${prj?.clientDisplayName || "Client"} (${opp.city || ""} ${opp.countryName || ""})
- Budget: ${prj?.budgetMin ? `${prj.budgetMin} to ${prj.budgetMax || ""} ${prj.currency}` : "Not specified"}
- Required Technologies: ${skills.join(", ") || "Web development"}
- Description: ${(prj?.fullDescription || opp.summary || "").slice(0, 2000)}
- Outreach Channel: ${channel}
- Target Language: ${lang.name}`;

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
            temperature: 0.3,
          },
        });

        const text = res.text?.trim();
        if (text) {
          parsedResult = JSON.parse(text);
        }
      } catch (err: any) {
        logger.warn(`[ProjectProposalEngine] Gemini generation failed: ${err.message}. Trying Groq...`);
      }
    }

    // 2. Secondary Fallback: Groq AI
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
            temperature: 0.3,
          }),
          signal: AbortSignal.timeout(10000),
        });

        if (groqRes.ok) {
          const data = await groqRes.json();
          const content = data.choices?.[0]?.message?.content?.trim();
          if (content) parsedResult = JSON.parse(content);
        }
      } catch (err: any) {
        logger.warn(`[ProjectProposalEngine] Groq generation failed: ${err.message}. Trying OpenAI...`);
      }
    }

    // 3. Tertiary Fallback: OpenAI ChatGPT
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
            temperature: 0.3,
          }),
          signal: AbortSignal.timeout(12000),
        });

        if (openAiRes.ok) {
          const data = await openAiRes.json();
          const content = data.choices?.[0]?.message?.content?.trim();
          if (content) parsedResult = JSON.parse(content);
        }
      } catch (err: any) {
        logger.warn(`[ProjectProposalEngine] OpenAI generation failed: ${err.message}`);
      }
    }

    // 4. Deterministic Fail-Safe Fallback
    if (!parsedResult || !parsedResult.body) {
      parsedResult = this.generateDeterministicProposal(opp, lang.code, channel, skills, portfolioMatches);
    }

    const subject = parsedResult.subject || `Proposal: ${opp.title}`;
    const body = parsedResult.body;

    // Check if auto-send via Email is enabled and recipient is an email address
    let outreachStatus: "SENT_AUTOMATICALLY" | "DRAFT_READY" = "DRAFT_READY";
    const autoSendEmail = process.env.AUTO_SEND_OUTREACH_EMAILS === "true";

    if (autoSendEmail && channel === "EMAIL" && recipientContact && recipientContact.includes("@") && emailClient.isConfigured()) {
      try {
        logger.info(`[ProjectProposalEngine] Auto-sending email proposal to client: ${recipientContact}...`);
        const sendResult = await emailClient.sendEmail({
          to: recipientContact,
          subject,
          text: body,
        });

        if (sendResult.success) {
          outreachStatus = "SENT_AUTOMATICALLY";
          logger.info(`[ProjectProposalEngine] Successfully sent email to client: ${recipientContact} (MessageId: ${sendResult.messageId})`);
        } else {
          logger.warn(`[ProjectProposalEngine] Failed to auto-send email to ${recipientContact}: ${sendResult.error}`);
        }
      } catch (sendErr: any) {
        logger.error(`[ProjectProposalEngine] Exception auto-sending email: ${sendErr.message}`);
      }
    }

    // 5. Persist to database in prisma.outreachDraft
    const existingDraft = await prisma.outreachDraft.findFirst({
      where: { opportunityId: opp.id },
      orderBy: { createdAt: "desc" },
    });

    let draftId: string;
    const draftStatus = outreachStatus === "SENT_AUTOMATICALLY" ? "SENT_MANUALLY" : "DRAFT";

    if (existingDraft) {
      const updated = await prisma.outreachDraft.update({
        where: { id: existingDraft.id },
        data: {
          channel,
          language: lang.code,
          subject,
          body,
          status: draftStatus as any,
          generatedBy: "AI_PROPOSAL_ENGINE",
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
          generatedBy: "AI_PROPOSAL_ENGINE",
        },
      });
      draftId = created.id;
    }

    // Update opportunity status
    const targetStatus = outreachStatus === "SENT_AUTOMATICALLY" ? "CONTACTED_MANUALLY" : "OUTREACH_DRAFT_READY";
    if (opp.status === "NEW" || opp.status === "QUALIFIED" || opp.status === "HIGH_PRIORITY" || opp.status === "OUTREACH_DRAFT_READY") {
      await prisma.opportunity.update({
        where: { id: opp.id },
        data: {
          status: targetStatus as any,
        },
      });
    }

    logger.info(`[ProjectProposalEngine] Generated proposal for "${opp.title}" in ${lang.name} [Channel: ${channel}, Status: ${outreachStatus}, DraftId: ${draftId}]`);

    return {
      draftId,
      opportunityId: opp.id,
      channel,
      targetLanguage: lang.code,
      targetLanguageName: lang.name,
      recipientContact,
      subject,
      body,
      outreachStatus,
    };
  }

  /**
   * Deterministic high-quality fallback proposal when AI APIs are unreachable
   */
  private generateDeterministicProposal(
    opp: any,
    langCode: string,
    channel: string,
    skills: string[],
    portfolio: UserPortfolioItem[]
  ): { subject: string; body: string } {
    const tech = skills.join(", ") || "توسعه مدرن وب، فرانت‌اند و بک‌اند";

    if (langCode === "fa") {
      const subject = `پیشنهاد همکاری و پذیرش پروژه: ${opp.title} - شرکت اروم‌سیما`;
      const body = `با سلام و احترام،

اینجانب پارسا رحمانی، مدیر فنی و مهندس ارشد نرم‌افزار شرکت فناوری و توسعه اروم‌سیما (UrumSima) هستم.

مشخصات و نیازمندی‌های پروژه «${opp.title}» را با دقت و به‌طور کامل بررسی کردم. بدین‌وسیله شرکت اروم‌سیما آمادگی کامل خود را برای پذیرش این پیشنهاد و اجرای صفر تا صد پروژه با بالاترین استانداردهای مهندسی نرم‌افزار، معماری پایدار و در چارچوب زمان‌بندی و بودجه مدنظر شما اعلام می‌نماید.

برای بررسی پیشینه حرفه‌ای، تخصص‌ها و راهکارهای نرم‌افزاری شرکت ما، می‌توانید از وب‌سایت رسمی اروم‌سیما بازدید بفرمایید:
🌐 وب‌سایت شرکت: https://urumsima.com

در صورتی که تمایل داشته باشید، با کمال میل نمونه‌کارهای آنلاین، پروژه‌های زنده و دموهای فنی متناسب با این پروژه (${tech}) را خدمتتان ارسال می‌کنیم یا در قالب یک گفتگوی کوتاه، جزئیات مراحل کار را نهایی خواهیم کرد.

با احترام،
پارسا رحمانی
مدیر فنی - شرکت اروم‌سیما (UrumSima)
🌐 وب‌سایت: https://urumsima.com
📧 ایمیل: ${USER_PROFILE.email}
💬 واتساپ: ${USER_PROFILE.whatsapp}
✈️ تلگرام: ${USER_PROFILE.telegram || ""}`;
      return { subject, body };
    }

    if (langCode === "de") {
      const techDe = skills.join(", ") || "Moderne Full-Stack Web- und Software-Architektur";
      const subject = `Projektannahme & Kooperationsangebot: ${opp.title} - UrumSima`;
      const body = `Sehr geehrte Damen und Herren,

mein Name ist Parsa Rahmani, technischer Leiter und Senior Software-Ingenieur bei UrumSima Technologies.

Ich habe Ihre Anforderungen für das Projekt "${opp.title}" eingehend analysiert. Im Namen von UrumSima nehmen wir das Projektangebot sehr gerne an und bestätigen unsere uneingeschränkte Bereitschaft, das Vorhaben von Anfang bis Ende mit höchster architektonischer Qualität, sauberem Code und termingerecht innerhalb Ihres Budgets umzusetzen.

Einen umfassenden Überblick über unsere Arbeitsweise, Qualitätsstandards und Unternehmenslösungen finden Sie auf unserer offiziellen Website:
🌐 Unternehmenswebsite: https://urumsima.com

Falls Sie interessiert sind, senden wir Ihnen بسیار gerne gezielte Live-Referenzprojekte, Codebeispiele und Demos zu, die genau zu Ihren Anforderungen (${techDe}) passen. Gerne können wir die Details auch in einem kurzen Gespräch abstimmen.

Mit freundlichen Grüßen,
Parsa Rahmani
Technischer Leiter - UrumSima Technologies
🌐 Website: https://urumsima.com
📧 E-Mail: ${USER_PROFILE.email}
💬 WhatsApp / Tel: ${USER_PROFILE.whatsapp}
✈️ Telegram: ${USER_PROFILE.telegram || ""}`;
      return { subject, body };
    }

    // English Default - 100% PURE ENGLISH (Zero Persian text)
    const techEn = skills.join(", ") || "Modern Full-Stack Web & Software Architecture";
    const subject = `Project Acceptance & Technical Proposal: ${opp.title} - UrumSima`;
    const body = `Hello,

My name is Parsa Rahmani, Technical Lead and Senior Software Engineer at UrumSima Technologies.

I have thoroughly analyzed your project requirements for "${opp.title}". On behalf of UrumSima, I would like to formally accept your project offer and confirm our full readiness to execute and deliver this project end-to-end with the highest software engineering standards, clean architecture, and on schedule within your budget.

To explore our corporate background, enterprise standards, and digital solutions, please visit our official website:
🌐 Company Website: https://urumsima.com

If you are interested, we would be delighted to send over relevant live portfolio samples, working demos, and case studies specifically matching your tech requirements (${techEn}), or schedule a brief 5-minute call to discuss the delivery roadmap.

Best regards,
Parsa Rahmani
Technical Lead - UrumSima Technologies
🌐 Website: https://urumsima.com
✉️ Email: ${USER_PROFILE.email}
💬 WhatsApp / Phone: ${USER_PROFILE.whatsapp}
✈️ Telegram: ${USER_PROFILE.telegram || ""}`;
    return { subject, body };
  }
}

export const projectProposalEngine = new ProjectProposalEngine();
export default projectProposalEngine;
