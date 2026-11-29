import { GoogleGenAI } from "@google/genai";
import prisma from "@/lib/db/prisma";
import logger from "@/lib/logger";
import { getGeminiModel, isGeminiConfigured } from "@/modules/ai-scoring/gemini-service";
import { USER_PROFILE, UserPortfolioItem } from "@/config/user-profile";
import { getOutreachSettings } from "@/config/outreach-settings";
import { emailClient } from "@/lib/email/email-client";
import { whatsappClient } from "../notifications/whatsapp-client";
import { stripWebsiteUrls, businessOutreachEngine, normalizePhoneNumber } from "@/modules/ai-outreach/business-outreach-engine";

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

const PLATFORM_INTERNAL_DOMAINS = [
  "freelancer.com",
  "upwork.com",
  "fiverr.com",
  "karlancer.com",
  "ponisha.ir",
  "ponisha.com",
  "parscoders.com",
  "weworkremotely.com",
  "reddit.com",
  "craigslist.org",
  "arbeitnow.com",
  "remotive.com",
  "workingnomads.com",
  "divar.ir",
  "sheypoor.com",
  "sentry.io",
  "example.com",
  "google.com",
  "cloudflare.com",
  "github.com",
];

export class ProjectProposalEngine {
  /**
   * Resolve target language and human-readable name based on listing language or country
   */
  resolveTargetLanguage(opp: any): { code: string; name: string } {
    const text = `${opp.title || ""} ${opp.summary || ""} ${opp.projectListing?.fullDescription || ""}`;
    const res = businessOutreachEngine.resolveTargetLanguage(opp.countryCode, {
      text,
      phone: opp.primaryContactValue,
    });
    return { code: res.code, name: res.name };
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
   * Extract target phone/WhatsApp and target email from opportunity and its descriptions
   */
  extractContacts(opp: any): { phone: string | null; email: string | null } {
    let phone: string | null = null;
    let email: string | null = null;

    const prj = opp.projectListing;
    const combinedText = `${opp.title || ""} ${opp.summary || ""} ${prj?.fullDescription || ""} ${JSON.stringify(opp.contacts || [])} ${JSON.stringify(prj?.rawMetadata || {})}`;

    // 1. Direct fields from DB
    if (opp.primaryContactMethod === "WHATSAPP" || opp.primaryContactMethod === "PHONE") {
      phone = opp.primaryContactValue;
    } else if (opp.primaryContactMethod === "EMAIL") {
      email = opp.primaryContactValue;
    }

    // 2. Check contacts array
    if (Array.isArray(opp.contacts)) {
      for (const c of opp.contacts) {
        if (!phone && (c.type === "WHATSAPP" || c.type === "PHONE")) {
          phone = c.value;
        }
        if (!email && c.type === "EMAIL") {
          email = c.value;
        }
      }
    }

    // 3. Fallback regex for phone/whatsapp in text
    if (!phone) {
      const waLinkMatch = combinedText.match(/(?:wa\.me\/|api\.whatsapp\.com\/send\?phone=)(\d{8,16})/i);
      if (waLinkMatch) {
        phone = waLinkMatch[1];
      } else {
        const iranMobileMatch = combinedText.match(/\b(?:09|\+989|00989)\d{9}\b/);
        if (iranMobileMatch) {
          phone = iranMobileMatch[0];
        } else {
          const intlPhoneMatch = combinedText.match(/\b(?:\+90|\+964|\+971|\+966|\+1|\+44|\+49|\+33)\d{8,13}\b/);
          if (intlPhoneMatch) {
            phone = intlPhoneMatch[0];
          }
        }
      }
    }

    // 4. Fallback regex for email in text
    if (!email) {
      const emailMatches = combinedText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g);
      if (emailMatches) {
        const validEmail = emailMatches.find((e) => {
          const lower = e.toLowerCase();
          return !PLATFORM_INTERNAL_DOMAINS.some((d) => lower.includes(d));
        });
        if (validEmail) email = validEmail;
      }
    }

    return { phone, email };
  }

  /**
   * Generates a tailored, friendly proposal from UrumSima Team and automatically dispatches:
   * 1. FIRST via WhatsApp (if phone number is available)
   * 2. SECOND via Email (if no phone or WhatsApp fails)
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
    const skills: string[] = (prj?.requiredSkills as string[]) || [];
    const portfolioMatches = this.matchRelevantPortfolio(skills);

    const { phone: targetPhone, email: targetEmail } = this.extractContacts(opp);

    // Initial preference: WhatsApp if phone exists, otherwise Email
    const preferredChannel = targetPhone ? "WHATSAPP" : (targetEmail ? "EMAIL" : "PROPOSAL");

    const companyName = lang.code === "fa" ? "شرکت اروم‌سیما" : "UrumSima Technologies";
    const teamTitle = lang.code === "fa" ? "تیم اروم‌سیما" : "UrumSima Team";

    const outreachCfg = getOutreachSettings();
    const rootPitchTemplate = lang.code === "fa" ? outreachCfg.rootTemplateFa : outreachCfg.rootTemplateEn;
    const activeWa = outreachCfg.whatsappNumber || USER_PROFILE.whatsapp;
    const activeTg = outreachCfg.telegramUrl || "https://t.me/Urumsimaa";
    const activeTgHandle = outreachCfg.telegramHandle || "@Urumsimaa";
    const activeEmail = outreachCfg.email || USER_PROFILE.email;

    // Build friendly, conversational system prompt strictly adhering to user directives
    const systemPrompt = `You are writing a project response and proposal on behalf of the software engineering and web development team at "${companyName}".

CORE VALUE PROPOSITION / ROOT MESSAGE (100% MANDATORY):
Your outreach message MUST strictly be rooted in and built upon this core principle:
"${rootPitchTemplate}"

Key Mandate:
- Before any payment, our team prepares the initial design / prototype.
- When the client reviews and approves, payment is collected.
- We deliver high-quality website, app, logo, or whatever content/services they need.
- Direct contact: Telegram ${activeTg} (${activeTgHandle}) and WhatsApp ${activeWa}.

CRITICAL USER DIRECTIVES:
1. STRICTLY NO INDIVIDUAL NAMES: Never mention individual names. You represent the collective TEAM only.
2. STRICTLY NO "من" (I / me): Write strictly using "ما" (we) / "تیم ما" (our team) / "تیم اروم‌سیما" (UrumSima Team). Under NO circumstance use individual singular pronouns.
3. TONE MUST BE FRIENDLY & CONVERSATIONAL ("یک‌ذره خودمونی‌تر و روان"):
   - Be warm, human, polite, and approachable.
   - Avoid stiff, robotic, or bureaucratic corporate phrasing.
   - Write like a friendly, skilled engineering team reaching out directly to help build their project.
4. STRICT MONOLINGUAL MANDATE (ZERO FOREIGN SCRIPT):
   - Target Language: 100% strictly in ${lang.name} (language code: ${lang.code}).
   - If Persian: 100% fluent Persian without English sentences.
   - If English: 100% natural, fluent English without any Persian or Arabic characters.
   - If German, Turkish, Arabic, French, Spanish, Russian: 100% in that native language.
5. NO WEBSITE URLS:
   - Do NOT include any website link, domain name, or URL anywhere in the message or signature (no urumsima.com).
   - Communication channels are WhatsApp (${activeWa}), Telegram (${activeTg}), and Email (${activeEmail}).

MESSAGE STRUCTURE (Natural & Friendly):
1. Friendly greeting ("سلام! ما در اروم‌سیما دقیقاً نیاز شما رو درک کردیم" / "Hi there! At UrumSima we understand your exact needs").
2. Reference their project/request regarding "${opp.title}".
3. Clear value proposition: Free initial design before any payment, payment only upon approval, high quality delivery of site, app, logo or digital solution.
4. Invitation to take the next step with confidence.
5. Sign-off strictly as:
   In Persian:
   با احترام و آرزوی موفقیت،
   از طرف تیم اروم‌سیما
   💬 واتساپ: ${activeWa}
   ✈️ تلگرام مستقیم: ${activeTg} (${activeTgHandle})
   📧 ایمیل: ${activeEmail}

   In English / Other Languages:
   Best regards,
   From the UrumSima Team
   💬 WhatsApp: ${activeWa}
   ✈️ Direct Telegram: ${activeTg} (${activeTgHandle})
   📧 Email: ${activeEmail}

OUTPUT FORMAT: Return STRICT JSON adhering to this schema:
{
  "subject": "Natural, compelling subject line strictly in ${lang.name}",
  "body": "The complete, friendly proposal text ready to send"
}`;

    const userPrompt = `Project Details:
- Title: ${opp.title}
- Source: ${prj?.sourcePlatform || "Public listing"}
- Client/Location: ${prj?.clientDisplayName || "Client"} (${opp.city || ""} ${opp.countryName || ""})
- Budget: ${prj?.budgetMin ? `${prj.budgetMin} to ${prj.budgetMax || ""} ${prj.currency}` : "Not specified"}
- Required Technologies: ${skills.join(", ") || "Web & software development"}
- Description: ${(prj?.fullDescription || opp.summary || "").slice(0, 2000)}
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
            temperature: 0.4,
          },
        });

        const text = res.text?.trim();
        if (text) {
          parsedResult = JSON.parse(text);
        }
      } catch (err: any) {
        logger.warn(`[ProjectProposalEngine] Gemini proposal generation failed: ${err.message}. Trying Groq...`);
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
            temperature: 0.4,
          }),
          signal: AbortSignal.timeout(10000),
        });

        if (groqRes.ok) {
          const data = await groqRes.json();
          const content = data.choices?.[0]?.message?.content?.trim();
          if (content) parsedResult = JSON.parse(content);
        }
      } catch (err: any) {
        logger.warn(`[ProjectProposalEngine] Groq proposal generation failed: ${err.message}. Trying OpenAI...`);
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
            temperature: 0.4,
          }),
          signal: AbortSignal.timeout(12000),
        });

        if (openAiRes.ok) {
          const data = await openAiRes.json();
          const content = data.choices?.[0]?.message?.content?.trim();
          if (content) parsedResult = JSON.parse(content);
        }
      } catch (err: any) {
        logger.warn(`[ProjectProposalEngine] OpenAI proposal generation failed: ${err.message}`);
      }
    }

    // 4. Deterministic Fail-Safe Fallback
    if (!parsedResult || !parsedResult.body) {
      parsedResult = this.generateDeterministicProposal(opp, lang.code, skills, portfolioMatches);
    }

    const subject = parsedResult.subject || `Project Collaboration: ${opp.title}`;
    const rawBody = parsedResult.body || "";
    // Clean any unwanted URLs and ensure clean formatting
    const body = stripWebsiteUrls(rawBody);

    // =========================================================================
    // DISPATCH LOGIC (FIRST WHATSAPP, THEN EMAIL)
    // "قراره موتور بگرده و هرکسی هر کجای دنیا یک آگهی گذاشت اول واتساپ و بعدش ایمیل ارسال میکنه"
    // =========================================================================
    let outreachStatus: "SENT_AUTOMATICALLY" | "DRAFT_READY" = "DRAFT_READY";
    let finalChannel: "EMAIL" | "WHATSAPP" | "TELEGRAM" | "CONTACT_FORM" | "REDDIT_DM" | "PROPOSAL" = preferredChannel;
    let finalRecipientContact: string | null = null;

    // STEP 1: Attempt WhatsApp Dispatch First (Strict User Mandate: Always WhatsApp First)
    let sentViaWhatsApp = false;
    let sentViaEmail = false;

    if (targetPhone && process.env.WHATSAPP_ENABLED === "true") {
      const cleanPhone = normalizePhoneNumber(targetPhone, opp.countryCode);
      if (cleanPhone.length >= 8) {
        try {
          logger.info(`[ProjectProposalEngine] 💬 Step 1: Dispatching proposal via WhatsApp to +${cleanPhone} for "${opp.title}"...`);
          const waResult = await whatsappClient.sendTextMessage(cleanPhone, body);
          if (waResult.success) {
            sentViaWhatsApp = true;
            outreachStatus = "SENT_AUTOMATICALLY";
            finalChannel = "WHATSAPP";
            finalRecipientContact = `+${cleanPhone}`;
            logger.info(`[ProjectProposalEngine] ✔ Proposal successfully sent via WhatsApp to +${cleanPhone} (MsgId: ${waResult.messageId})`);
          } else {
            logger.warn(`[ProjectProposalEngine] WhatsApp dispatch failed: ${waResult.error}. Moving to Email...`);
          }
        } catch (waErr: any) {
          logger.warn(`[ProjectProposalEngine] WhatsApp dispatch error: ${waErr.message}. Moving to Email...`);
        }
      }
    }

    // STEP 2: Attempt Email Dispatch Second (Strict User Mandate: then Email)
    if (targetEmail && targetEmail.includes("@") && emailClient.isConfigured()) {
      try {
        logger.info(`[ProjectProposalEngine] 📧 Step 2: Dispatching proposal via Email to ${targetEmail} for "${opp.title}"...`);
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
          logger.info(`[ProjectProposalEngine] ✔ Proposal successfully sent via Email to ${targetEmail} (MsgId: ${emailResult.messageId})`);
        } else {
          logger.warn(`[ProjectProposalEngine] Email dispatch failed: ${emailResult.error}`);
        }
      } catch (mailErr: any) {
        logger.error(`[ProjectProposalEngine] Email dispatch exception: ${mailErr.message}`);
      }
    }

    if (!finalRecipientContact) {
      finalRecipientContact = targetPhone || targetEmail || null;
    }

    // Persist to database in prisma.outreachDraft
    const existingDraft = await prisma.outreachDraft.findFirst({
      where: { opportunityId: opp.id },
      orderBy: { createdAt: "desc" },
    });

    let draftId: string;
    const draftStatus = outreachStatus === "SENT_AUTOMATICALLY" ? "SENT_MANUALLY" : "DRAFT";
    const sentDate = outreachStatus === "SENT_AUTOMATICALLY" ? new Date() : null;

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
          generatedBy: "AI_PROPOSAL_ENGINE",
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
          generatedBy: "AI_PROPOSAL_ENGINE",
        },
      });
      draftId = created.id;
    }

    // Record Activity if sent
    if (outreachStatus === "SENT_AUTOMATICALLY") {
      const channelsUsed = [sentViaWhatsApp ? "واتساپ" : "", sentViaEmail ? "ایمیل" : ""].filter(Boolean).join(" و ");
      await prisma.activity.create({
        data: {
          opportunityId: opp.id,
          type: "OUTREACH_LOGGED",
          description: `پیشنهاد پروژه تیم اروم‌سیما از طریق ${channelsUsed} به ${finalRecipientContact} ارسال شد.`,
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
    if (opp.status === "NEW" || opp.status === "QUALIFIED" || opp.status === "HIGH_PRIORITY" || opp.status === "OUTREACH_DRAFT_READY") {
      await prisma.opportunity.update({
        where: { id: opp.id },
        data: {
          status: targetStatus as any,
        },
      });
    }

    logger.info(`[ProjectProposalEngine] Proposal processed for "${opp.title}" in ${lang.name} [Channel: ${finalChannel}, Status: ${outreachStatus}, Recipient: ${finalRecipientContact || "none"}]`);

    return {
      draftId,
      opportunityId: opp.id,
      channel: finalChannel,
      targetLanguage: lang.code,
      targetLanguageName: lang.name,
      recipientContact: finalRecipientContact,
      subject,
      body,
      outreachStatus,
    };
  }

  /**
   * Deterministic conversational fallback proposal (strictly "ما / تیم ما" and "از طرف تیم اروم‌سیما")
   */
  private generateDeterministicProposal(
    opp: any,
    langCode: string,
    skills: string[],
    portfolio: UserPortfolioItem[]
  ): { subject: string; body: string } {
    const tech = skills.join(", ") || "توسعه مدرن وب، فرانت‌اند و بک‌اند";

    if (langCode === "fa") {
      const subject = `پیشنهاد همکاری: ${opp.title} - تیم اروم‌سیما`;
      const body = `سلام و درود،

ما آگهی و نیازمندی‌های پروژه شما درباره «${opp.title}» رو دیدیم و بررسی کردیم.
ما توی تیم اروم‌سیما آمادگی کامل داریم که این پروژه رو با بالاترین کیفیت مهندسی نرم‌افزار، زمان‌بندی دقیق و هزینه مناسب براتون انجام بدیم.

اگر مایل باشید، خیلی خوشحال می‌شیم چند نمونه‌کار زنده و دموهای فنی مرتبط (${tech}) رو خدمتتون ارسال کنیم یا در قالب یک گفتگوی کوتاه، درباره مراحل کار با هم صحبت کنیم.

با احترام و آرزوی موفقیت،
از طرف تیم اروم‌سیما
💬 واتساپ: ${USER_PROFILE.whatsapp}
📧 ایمیل: ${USER_PROFILE.email}`;
      return { subject, body };
    }

    if (langCode === "tr") {
      const techTr = skills.join(", ") || "Modern Web Geliştirme ve Yazılım Mimarisi";
      const subject = `İş Birliği Teklifi: ${opp.title} - UrumSima Ekibi`;
      const body = `Merhabalar,

"${opp.title}" başlıklı projenizi inceledik.
UrumSima ekibi olarak bu projeyi yüksek kalite standartları, temiz kod mimarisi ve bütçenize uygun olarak zamanında hayata geçirmekten memnuniyet duyarız.

İlgilenirseniz, projenizle ilgili referanslarımızı (${techTr}) ve canlı demolarımızı paylaşabilir veya kısa bir görüşme planlayabiliriz.

Saygılarımızla,
UrumSima Ekibi Adına
💬 WhatsApp: ${USER_PROFILE.whatsapp}
📧 E-posta: ${USER_PROFILE.email}`;
      return { subject, body };
    }

    if (langCode === "ar") {
      const techAr = skills.join(", ") || "تطوير الويب الحديث والبرمجيات المتكاملة";
      const subject = `عرض تعاون لتنفيذ مشروع: ${opp.title} - فريق أوروم سيما`;
      const body = `مرحباً بك،

لقد اطلعنا على تفاصيل مشروعكم "${opp.title}" وقمنا بدراسة متطلباته بعناية.
نحن في فريق أوروم سيما (UrumSima) على أتم الاستعداد لتنفيذ المشروع بأعلى معايير الجودة البرمجية، وفي الوقت المحدد ووفق الميزانية المناسبة لكم.

إذا كنتم ترغبون، يسعدنا جداً مشاركة نماذج أعمال حية ومشاريع سابقة مشابهة (${techAr})، أو إجراء محادثة سريعة لمناقشة التفاصيل.

مع خالص التحية والتقدير،
من طرف فريق أوروم سيما
💬 واتساب: ${USER_PROFILE.whatsapp}
📧 بريد إلكتروني: ${USER_PROFILE.email}`;
      return { subject, body };
    }

    if (langCode === "de") {
      const techDe = skills.join(", ") || "Moderne Webentwicklung und Software-Architektur";
      const subject = `Projektzusammenarbeit: ${opp.title} - UrumSima Team`;
      const body = `Hallo,

wir haben Ihre Projektausschreibung für "${opp.title}" gesehen und die Anforderungen geprüft.
Unser Team bei UrumSima unterstützt Sie sehr gerne dabei, dieses Vorhaben mit hoher architektonischer Qualität, sauberem Code und termingerecht innerhalb Ihres Budgets umzusetzen.

Falls Sie interessiert sind, senden wir Ihnen gerne passende Live-Demos und Referenzen (${techDe}) zu oder stimmen die Details kurz gemeinsam ab.

Beste Grüße,
Ihr UrumSima-Team
💬 WhatsApp / Tel: ${USER_PROFILE.whatsapp}
📧 E-Mail: ${USER_PROFILE.email}`;
      return { subject, body };
    }

    // English Default
    const techEn = skills.join(", ") || "Modern Full-Stack Web & Software Architecture";
    const subject = `Project Collaboration: ${opp.title} - UrumSima Team`;
    const body = `Hi there,

We came across your project regarding "${opp.title}" and reviewed what you need.
Our team at UrumSima would love to help you build and deliver this end-to-end with high quality, clean code, and right on schedule within your budget.

If you're interested, we'd be happy to share a few relevant live demos and past projects (${techEn}), or have a brief chat to go over the details.

Best regards,
From the UrumSima Team
💬 WhatsApp: ${USER_PROFILE.whatsapp}
✉️ Email: ${USER_PROFILE.email}`;
    return { subject, body };
  }

  /**
   * Automatically dispatches proposals for any pending project listings (Motor B)
   * that have direct contacts (phone/whatsapp or email).
   * Follows strict user priority: Always WhatsApp first, and then Email!
   */
  async dispatchPendingProjectOutreach(batchSize = 10): Promise<{
    processed: number;
    sent: number;
    drafted: number;
  }> {
    const pendingOpps = await prisma.opportunity.findMany({
      where: {
        isDoNotContact: false,
        status: { in: ["NEW", "QUALIFIED", "HIGH_PRIORITY", "OUTREACH_DRAFT_READY"] as any },
        OR: [
          { type: "PROJECT_LISTING" },
          { projectListing: { isNot: null } },
        ],
        AND: [
          {
            OR: [
              { primaryContactValue: { not: null } },
              { contacts: { some: { type: { in: ["PHONE", "WHATSAPP", "EMAIL"] as any } } } },
            ],
          },
        ],
        outreachDrafts: {
          none: {
            status: { in: ["SENT_MANUALLY", "REPLIED"] as any },
          },
        },
      },
      take: batchSize,
      orderBy: [{ scoreOverall: "desc" }, { createdAt: "desc" }],
    });

    let sent = 0;
    let drafted = 0;

    for (const opp of pendingOpps) {
      try {
        const res = await this.generateProposal(opp.id);
        if (res.outreachStatus === "SENT_AUTOMATICALLY") {
          sent++;
        } else {
          drafted++;
        }
        await new Promise((resolve) => setTimeout(resolve, 500));
      } catch (err: any) {
        logger.warn(`[ProjectProposalEngine] Error dispatching pending project ${opp.id}: ${err.message}`);
      }
    }

    if (pendingOpps.length > 0) {
      logger.info(
        `[ProjectProposalEngine] Dispatched pending project outreach: ${pendingOpps.length} processed (${sent} sent, ${drafted} drafted)`
      );
    }

    return { processed: pendingOpps.length, sent, drafted };
  }
}

export const projectProposalEngine = new ProjectProposalEngine();
export default projectProposalEngine;
