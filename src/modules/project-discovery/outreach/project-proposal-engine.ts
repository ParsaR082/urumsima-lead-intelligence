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

    // Platform-specific formatting guidelines
    let platformGuidelines = "";
    switch (channel) {
      case "WHATSAPP":
      case "TELEGRAM":
        platformGuidelines = `
- Platform: Direct Messenger (${channel}).
- Tone: Friendly, responsive, direct, and concise (100 - 150 words maximum).
- Structure:
  1. Warm greeting and specific mention of their project "${opp.title}".
  2. One sentence highlighting our relevant experience with their exact required tech (${skills.join(", ") || "web development"}).
  3. Include 1 key portfolio demo link: ${portfolioMatches[0]?.url || USER_PROFILE.websiteUrl}.
  4. Offer: Free 10-minute discovery chat or initial wireframe preview.
  5. Low-friction call to action asking if they're available for a quick chat today.
  6. Sign off with REAL info:
     "${USER_PROFILE.fullName} | ${USER_PROFILE.brandOrStudioName}
     WhatsApp: ${USER_PROFILE.whatsapp}
     Email: ${USER_PROFILE.email}
     Portfolio: ${USER_PROFILE.websiteUrl}"`.trim();
        break;

      case "REDDIT_DM":
        platformGuidelines = `
- Platform: Reddit Direct Message / Forum message.
- Tone: Casual yet professional, developer-to-client, zero corporate fluff or sales buzzwords.
- Structure:
  1. Direct opening referencing their post: "Saw your post about ${opp.title} on Reddit."
  2. Clear bullet points outlining how we can deliver this cleanly and quickly.
  3. Mention similar work built: ${portfolioMatches.map((p) => `${p.title} (${p.url})`).join(", ")}.
  4. Timeframe estimate & clear hourly ($${USER_PROFILE.pricing.hourlyRateUsd}/hr) or fixed proposal offer.
  5. Close with: "Feel free to reply here, or we can connect on Telegram (${USER_PROFILE.telegram || ""}) or Email (${USER_PROFILE.email}) if you prefer."
  6. Sign off: "${USER_PROFILE.fullName} (${USER_PROFILE.websiteUrl})"`.trim();
        break;

      case "CONTACT_FORM":
        platformGuidelines = `
- Platform: Client Website Contact Form / RFP Ingestion Portal.
- Tone: Professional, structured, consultative.
- Length: 160 - 220 words.
- Structure:
  1. Professional greeting acknowledging their RFP/notice "${opp.title}".
  2. Technical Solution: Proposed architectural stack and milestones.
  3. Proven Track Record: Reference relevant case studies: ${portfolioMatches.map((p) => `${p.title}: ${p.url}`).join(" | ")}.
  4. Quality Guarantees: Automated tests, responsive design, ${USER_PROFILE.pricing.warrantyDays} days post-launch support.
  5. Next Steps: Invite them to schedule a brief technical consultation.
  6. Sign off with real contact details:
     ${USER_PROFILE.fullName}
     ${USER_PROFILE.brandOrStudioName}
     Email: ${USER_PROFILE.email}
     Phone: ${USER_PROFILE.phone}
     Website: ${USER_PROFILE.websiteUrl}`.trim();
        break;

      case "EMAIL":
      case "PROPOSAL":
      default:
        platformGuidelines = `
- Platform: Direct Client Email / Formal Technical Proposal.
- Tone: High-caliber, polished, persuasive, and thorough (180 - 260 words).
- Structure:
  1. Subject line: Clear, non-spammy, highly relevant (e.g. "Proposal: [Project Title] - Architecture & Delivery Approach").
  2. Appreciation of their project requirements and summary of how we understand their goal.
  3. Architectural Blueprint: 3 concise bullet points on how we'll build it using modern standards (${skills.join(", ") || "Fullstack Web"}).
  4. Relevant Case Studies: Citing ${portfolioMatches.map((p) => `${p.title} (${p.url})`).join(" & ")}.
  5. Timeline & Milestones: Phased delivery with clear weekly demos, milestone payment, and ${USER_PROFILE.pricing.warrantyDays}-day warranty.
  6. Call to Action: Gentle invitation for a brief 10-minute call or reply with questions.
  7. Professional signature with REAL information:
     Best regards,
     ${USER_PROFILE.fullName}
     ${USER_PROFILE.title} - ${USER_PROFILE.brandOrStudioName}
     Website: ${USER_PROFILE.websiteUrl}
     Email: ${USER_PROFILE.email}
     Phone / WhatsApp: ${USER_PROFILE.whatsapp}
     Telegram: ${USER_PROFILE.telegram || ""}`.trim();
        break;
    }

    const systemPrompt = `You are ${USER_PROFILE.fullName}, ${USER_PROFILE.title} representing "${USER_PROFILE.brandOrStudioName}" (${USER_PROFILE.websiteUrl}).
Your task is to write a winning, highly tailored, human-like proposal for this specific client request.

CRITICAL IDENTITY RULES:
- Never use fake or generic placeholder names. You are ${USER_PROFILE.fullName} from ${USER_PROFILE.brandOrStudioName}.
- Your contact details: Email: ${USER_PROFILE.email}, WhatsApp: ${USER_PROFILE.whatsapp}, Website: ${USER_PROFILE.websiteUrl}.
- Your live portfolio items:
${portfolioMatches.map((p) => `  * ${p.title} (${p.techStack}): ${p.url}`).join("\n")}

GOAL: Win the project by convincing the client that you are their best, most reliable, and highest-quality partner.
LANGUAGE: Write 100% fluently and natively in ${lang.name} (language code: ${lang.code}).

CRITICAL CONVERSION PRINCIPLES:
1. Tailor strictly to their specific project requirements: Mention their project details explicitly.
2. Value & Insight First: Show immediate technical grasp of their requirements (${skills.join(", ") || "modern web technologies"}).
3. Social Proof & Portfolio: Naturally integrate your real portfolio links.
4. Risk Elimination: Mention milestone-based delivery, clean documented code, and 30 days post-launch support.
5. Zero Clichés: Do not use robotic buzzwords ("cutting-edge", "game-changer", "delighted to bid"). Sound like an experienced, helpful senior engineer.
6. Follow the Channel Guidelines below strictly:
${platformGuidelines}

OUTPUT FORMAT: Return STRICT JSON adhering to this schema:
{
  "subject": "Concise, compelling subject line (for Email/Proposal)",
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
    const draftStatus = outreachStatus === "SENT_AUTOMATICALLY" ? "SENT" : "DRAFT";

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
    const portfolioLinks = portfolio.map((p) => `- ${p.title}: ${p.url}`).join("\n");
    const tech = skills.join(", ") || "Modern Web & Software Architecture";

    if (langCode === "fa") {
      const subject = `پیشنهاد همکاری و اجرای فنی: ${opp.title}`;
      const body = `با سلام و احترام،
من مشخصات پروژه «${opp.title}» را با دقت بررسی کردم.

اینجانب ${USER_PROFILE.fullName}، توسعه‌دهنده فول‌استک و فعال در قالب تیم ${USER_PROFILE.brandOrStudioName}، تخصص کامل در حوزه ${tech} دارم.

نمونه‌کارهای مرتبط:
${portfolioLinks}

رویکرد اجرای پروژه:
۱. تحلیل فنی دقیق نیازمندی‌ها و ارائه پیش‌نمایش اولیه
۲. توسعه فازبندی‌شده به همراه دموهای منظم و پیشرفت شفاف
۳. تضمین کیفیت، تست کامل و پشتیبانی ۳۰ روزه پس از تحویل

خوشحال می‌شوم در گفتگویی کوتاه، جزئیات فنی و زمان‌بندی را هماهنگ کنیم.

ارادتمند،
${USER_PROFILE.fullName}
${USER_PROFILE.brandOrStudioName}
🌐 وب‌سایت: ${USER_PROFILE.websiteUrl}
📧 ایمیل: ${USER_PROFILE.email}
💬 واتساپ: ${USER_PROFILE.whatsapp}
✈️ تلگرام: ${USER_PROFILE.telegram || ""}`;
      return { subject, body };
    }

    if (langCode === "de") {
      const subject = `Technischer Projektvorschlag: ${opp.title}`;
      const body = `Sehr geehrte Damen und Herren,

ich habe Ihre Projektanforderung für "${opp.title}" analysiert und möchte Ihnen unseren konkreten Umsetzungsvorschlag vorstellen.

Mein Name ist ${USER_PROFILE.fullName} (${USER_PROFILE.brandOrStudioName}). Als spezialisierter Web- & Software-Entwickler verfüge ich über umfassende praktische Erfahrung mit ${tech}.

Relevante Referenzprojekte:
${portfolioLinks}

Unser Ansatz:
1. Schnelle Umsetzung mit Fokus auf Qualität und saubere Architektur
2. Agile Meilensteine mit transparenten Zwischenständen
3. Umfassende Tests und ${USER_PROFILE.pricing.warrantyDays} Tage Support nach Übergabe

Gerne stimmen wir die Details in einem kurzen Gespräch mit Ihnen ab.

Mit freundlichen Grüßen,
${USER_PROFILE.fullName}
${USER_PROFILE.brandOrStudioName}
E-Mail: ${USER_PROFILE.email}
Web: ${USER_PROFILE.websiteUrl}
WhatsApp: ${USER_PROFILE.whatsapp}`;
      return { subject, body };
    }

    // English Default
    const subject = `Proposal: ${opp.title} - Technical Architecture & Delivery Approach`;
    const body = `Hi there,

I reviewed your project requirements for "${opp.title}" and wanted to reach out directly with my approach.

My name is ${USER_PROFILE.fullName} (${USER_PROFILE.brandOrStudioName}). I am a senior full-stack web engineer specializing in high-performance digital solutions, with hands-on expertise in ${tech}.

Here are two live projects with similar technical scopes:
${portfolioLinks}

My Proposed Approach:
1. Technical Clarity: Concrete architecture with immediate focus on your core milestones.
2. Fast, Milestone-Based Delivery: Working demos delivered weekly so you have full visibility.
3. Quality & Longevity: Clean, thoroughly tested code with ${USER_PROFILE.pricing.warrantyDays}-day post-launch warranty.

Would you be open to a brief 5-minute chat to discuss the scope and timeline?

Best regards,
${USER_PROFILE.fullName}
${USER_PROFILE.title} - ${USER_PROFILE.brandOrStudioName}
🌐 Portfolio: ${USER_PROFILE.websiteUrl}
✉️ Email: ${USER_PROFILE.email}
💬 WhatsApp: ${USER_PROFILE.whatsapp}
✈️ Telegram: ${USER_PROFILE.telegram || ""}`;
    return { subject, body };
  }
}

export const projectProposalEngine = new ProjectProposalEngine();
export default projectProposalEngine;
