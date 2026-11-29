import prisma from "@/lib/db/prisma";
import logger from "@/lib/logger";
import { whatsappClient } from "@/modules/project-discovery/notifications/whatsapp-client";
import { USER_PROFILE } from "@/config/user-profile";
import { getOutreachSettings } from "@/config/outreach-settings";
import { stripWebsiteUrls, businessOutreachEngine, BusinessTargetLanguage } from "./business-outreach-engine";
import { detectBusinessNiche } from "./niche-personalization";
import { businessDeepInspector, DeepBusinessInspectionResult } from "./business-deep-inspector";
import { detectAutomatedResponse } from "../outreach/auto-reply-detector";

export interface GeneratedOutreach {
  draftId: string;
  opportunityId: string;
  targetLanguage: string;
  targetLanguageName: string;
  channel: "WHATSAPP" | "EMAIL";
  recipientContact: string | null;
  subject?: string;
  body: string;
}

export class ChatGptOutreachService {
  /**
   * Maps country code to target native language and localized metadata, delegating to BusinessOutreachEngine
   */
  resolveTargetLanguage(countryCode?: string | null): BusinessTargetLanguage {
    return businessOutreachEngine.resolveTargetLanguage(countryCode);
  }

  /**
   * Generates a hyper-personalized, human-like outreach message using OpenAI ChatGPT (gpt-4o)
   * grounded in Gemini's prior strategic analysis.
   */
  async generateOutreach(
    opportunityId: string,
    options?: {
      forceLanguage?: string;
      customInstructions?: string;
    }
  ): Promise<GeneratedOutreach> {
    const opp = await prisma.opportunity.findUnique({
      where: { id: opportunityId },
      include: {
        businessLead: true,
        projectListing: true,
        contacts: true,
        analyses: {
          where: { status: "COMPLETED" },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });

    if (!opp) {
      throw new Error(`Opportunity with ID "${opportunityId}" not found`);
    }

    const hasAiKey =
      process.env.OPENROUTER_API_KEY ||
      process.env.OPENAI_API_KEY ||
      process.env.GROQ_API_KEY ||
      process.env.COHERE_API_KEY ||
      process.env.GEMINI_API_KEY;

    if (!hasAiKey) {
      throw new Error("هیچ کلید هوش مصنوعی فعالی در تنظیمات برنامه پیکربندی نشده است.");
    }

    const b = opp.businessLead;
    const prj = opp.projectListing;
    const latestGemini = opp.analyses[0];
    const geminiData = latestGemini?.structuredResult as any;

    const langObj = options?.forceLanguage
      ? { ...this.resolveTargetLanguage(options.forceLanguage), code: options.forceLanguage, name: options.forceLanguage }
      : this.resolveTargetLanguage(opp.countryCode);

    // Identify target contact
    const targetPhone =
      b?.whatsappPhone ||
      b?.phone ||
      opp.contacts.find((c) => c.type === "WHATSAPP")?.value ||
      opp.contacts.find((c) => c.type === "PHONE")?.value ||
      null;

    const targetEmail = b?.email || opp.contacts.find((c) => c.type === "EMAIL")?.value || null;
    const channel: "WHATSAPP" | "EMAIL" = targetPhone ? "WHATSAPP" : "EMAIL";
    const recipientContact = targetPhone || targetEmail;

    // Build context
    const hasWebsite = Boolean(b?.officialWebsiteUrl);
    const websiteUrl = b?.officialWebsiteUrl || null;
    const businessName = opp.title;
    const category = b?.businessType || b?.industryKey || prj?.category || "Commercial Business";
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

    // 0. Perform Deep Business & Instagram Inspection before drafting outreach
    let deepInspection: DeepBusinessInspectionResult | null = null;
    try {
      deepInspection = await businessDeepInspector.inspectBusiness(opportunityId);
    } catch (inspErr: any) {
      logger.warn(`[ChatGptOutreach] Deep inspection warning for ${opportunityId}: ${inspErr.message}`);
    }

    const location = [opp.city, opp.countryName].filter(Boolean).join(", ");

    const observedProductsText = deepInspection?.observedProducts?.length
      ? deepInspection.observedProducts.join(", ")
      : nicheInfo.productFocus;

    const criticalNeedsText = deepInspection?.criticalDigitalNeeds?.length
      ? deepInspection.criticalDigitalNeeds.map((n) => `  * ${n}`).join("\n")
      : "  * Needs a dedicated, modern digital catalog/web presence to eliminate order chaos.";

    const geminiSummary = geminiData?.businessSummary || latestGemini?.businessSummary || "";
    const geminiReasons = Array.isArray(geminiData?.opportunityReasons)
      ? geminiData.opportunityReasons.join("; ")
      : "";
    const geminiServices = Array.isArray(geminiData?.recommendedServices)
      ? geminiData.recommendedServices.join(", ")
      : "Custom Web Application, High-Converting UI/UX, SEO";

    const isFa = langObj.code === "fa";
    const companyName = langObj.company || (isFa ? "شرکت مهندسی نرم‌افزار اروم‌سیما (UrumSima)" : "UrumSima Technologies");
    const teamName = langObj.team || (isFa ? "تیم اروم‌سیما" : "The Engineering Team at UrumSima Technologies");

    const outreachSettings = getOutreachSettings();
    const rootPitchTemplate = isFa ? outreachSettings.rootTemplateFa : outreachSettings.rootTemplateEn;
    const activeWhatsapp = outreachSettings.whatsappNumber || USER_PROFILE.whatsapp;
    const activeTelegramUrl = outreachSettings.telegramUrl || "https://t.me/Urumsimaa";
    const activeTelegramHandle = outreachSettings.telegramHandle || "@Urumsimaa";

    const systemPrompt = `You are writing on behalf of ${teamName} (${companyName}).
You are writing a direct, warm, professional first outreach message to a real business at "${businessName}" located in ${location}.
The message MUST be written 100% fluently and exclusively in the target language: ${langObj.name} (language code: ${langObj.code}).

CORE MANDATORY ROOT PITCH (100% REQUIRED PRINCIPLE):
Your entire message must be structured around and reflect this core pitch:
"${rootPitchTemplate}"

Key Mandate:
- Before any payment, our team prepares the initial design/preview.
- Payment is only collected once the client approves the work.
- We deliver high-quality website, app, logo, or whatever content/digital presence they need.
- Communication channels: Direct Telegram: ${activeTelegramUrl} (${activeTelegramHandle}) and WhatsApp: ${activeWhatsapp}.

CRITICAL TONE & PERSPECTIVE RULES (100% MANDATORY - STRICT TEAM VOICE):
1. YOU MUST WRITE EXCLUSIVELY FROM THE FIRST-PERSON PLURAL PERSPECTIVE ("WE", "OUR TEAM"):
   - In Persian: Always use "ما", "تیم ما", "تیم مهندسی ما", and 1st-person plural verb conjugations (بررسی کردیم، مشاهده کردیم، می‌توانیم، طراحی می‌کنیم، در اختیارتان قرار می‌دهیم).
   - In English: Always use "we", "our team", "we reviewed", "our engineering team can build", "we would be delighted".
   - In German: Always use "wir", "unser Team", "wir haben geprüft", "unser Team kann erstellen".
   - In Spanish: Always use "nosotros", "nuestro equipo", "hemos analizado", "nuestro equipo puede diseñar".
   - In French: Always use "nous", "notre équipe", "nous avons examiné", "notre équipe peut concevoir".
   - In Italian: Always use "noi", "il nostro team", "abbiamo esaminato", "il nostro team può realizzare".
   - In Portuguese: Always use "nós", "nossa equipe", "analisamos", "nossa equipe pode desenvolver".
   - In Turkish: Always use "biz", "ekibimiz", "inceledik", "yazılım ekibimiz hazırlayabilir".
   - In Russian: Always use "мы", "наша команда", "мы изучили", "наша команда может разработать".
   - In Arabic: Always use "نحن", "فريقنا", "فريق التطوير الهندسي لدينا", "درسنا", "يسعدنا أن نقدم".
   - In Romanian: Always use "noi", "echipa noastră", "am analizat", "echipa noastră poate realiza".
   - In Greek: Always use "εμείς", "η ομάδα μας", "αναλύσαμε", "η ομάδα μας μπορεί να σχεδιάσει".
2. ABSOLUTELY FORBIDDEN TO USE FIRST-PERSON SINGULAR ("I", "ME", "MY"):
   - NEVER use "من", "اینجانب", "دیدم", "می‌توانم", "آماده کنم", "I", "me", "my", "myself", "ich", "je", "yo", "eu", "io", "я".
   - The message must sound like a cohesive, professional software team reaching out together.

CRITICAL PRODUCT & SERVICE PERSONALIZATION MANDATE (MANDATORY):
- You MUST explicitly talk about and praise the SPECIFIC products and services offered by this business: ${observedProductsText}!
${
  deepInspection?.hasInstagram
    ? `- Explicitly state that our team inspected their Instagram profile (@${deepInspection.instagramHandle || "page"}) and was deeply impressed by their collection, product aesthetics, and craftsmanship.`
    : ""
}
- Diagnose their exact operational bottleneck / digital need:
${criticalNeedsText}
- If they currently take orders through Instagram Direct or WhatsApp, highlight how manual order taking and inquiries create bottlenecks, and how an interactive dedicated web catalog / shop will automate their ordering process while preserving their high-touch customer care.
- Connect the FREE interactive prototype offer directly to showcasing those specific products and solving that bottleneck.

CRITICAL VALUE PROPOSITION & PROTOTYPE OFFER:
1. Tailored Context:
   ${
     hasWebsite
       ? `- The business already has a website (${websiteUrl}). State that our team reviewed it and spotted practical opportunities to significantly boost mobile speed, interactive UX, and customer conversions.`
       : `- The business currently does NOT have a dedicated corporate website. Emphasize how a modern, lightning-fast website designed by our team will act as a 24/7 digital showcase for their ${observedProductsText} to attract clients in ${location} and elevate their brand prestige.`
   }
2. Free Prototype Offer from the Team:
   - Explicitly offer: "Our team can design and build an initial live interactive preview prototype of your new website completely for FREE with zero obligation, tailored specifically to highlight your ${observedProductsText}. If you like our work, we can discuss taking it live together."
3. Human, Courteous, and Warm:
   - No robotic templates, no spammy buzzwords. Authentic and respectful peer-to-peer business communication.

CRITICAL MANDATE - NO WEBSITE URLS:
- DO NOT INCLUDE ANY WEBSITE URL, LINK, OR DOMAIN ADDRESS ANYWHERE IN THE MESSAGE OR SIGNATURE (do NOT write urumsima.com or any website URL).

Professional Signature:
${isFa ? "با احترام و آرزوی موفقیت،\nاز طرف تیم اروم‌سیما" : "Best regards,\nFrom UrumSima Team"}
${isFa ? "💬 واتساپ:" : "WhatsApp:"} ${activeWhatsapp}
${isFa ? "✈️ تلگرام مستقیم:" : "Telegram:"} ${activeTelegramUrl} (${activeTelegramHandle})
${isFa ? "📧 ایمیل:" : "Email:"} ${outreachSettings.email || USER_PROFILE.email}
${options?.customInstructions ? `Additional user instructions: ${options.customInstructions}` : ""}`;

    const userPrompt = `Target Business Context:
Business Name: ${businessName}
Niche Archetype: ${nicheInfo.niche} (${observedProductsText})
Sector: ${category}
Location: ${location}
Target Channel: ${channel}
Language: ${langObj.name}
Instagram Footprint: ${deepInspection?.hasInstagram ? `${deepInspection.instagramUrl} (@${deepInspection.instagramHandle})` : "Not detected"}
Instagram Bio / Content: ${deepInspection?.instagramBio || "None"}
Current Sales Model: ${deepInspection?.salesModelObserved || "Direct orders"}
Diagnosed Critical Needs:
${criticalNeedsText}
Authentic Admiration Points:
${(deepInspection?.admirationPoints || []).map((a) => `* ${a}`).join("\n") || `* High quality of ${observedProductsText}`}
Tailored Prototype Concept: ${deepInspection?.tailoredPrototypeProposal || nicheInfo.prototype.fa}

MANDATORY RULES:
1. Speak specifically about their real products/services (${observedProductsText})! Praise their quality and craftsmanship authentically.
${deepInspection?.hasInstagram ? `2. Mention reviewing their Instagram page (@${deepInspection.instagramHandle}) and admiring their work.` : ""}
3. Use ONLY "ما / تیم ما / We / Our team". Never use "من / I".
4. Address their operational bottleneck and offer the free live prototype tailored to those specific offerings built by our team.
5. Do NOT include any website URLs or links anywhere.
6. End with the team signature specified in the system instructions.`;

    logger.info(
      `[ChatGptOutreach] Generating outreach for "${businessName}" in ${langObj.name} (${langObj.code})...`
    );

    let generatedBody = "";
    let usedModel = "";

    // 1. Primary: OpenRouter (fast, reliable, handles all global languages natively)
    if (process.env.OPENROUTER_API_KEY) {
      try {
        const orRes = await fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
            "Content-Type": "application/json",
            "HTTP-Referer": "https://urumsima.ir",
            "X-Title": "UrumSima Lead Outreach",
          },
          body: JSON.stringify({
            model: "meta-llama/llama-3.3-70b-instruct",
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userPrompt },
            ],
            temperature: 0.7,
            max_tokens: 1200,
          }),
          signal: AbortSignal.timeout(25000),
        });

        if (orRes.ok) {
          const orData = await orRes.json();
          generatedBody = orData.choices?.[0]?.message?.content?.trim() || "";
          usedModel = "meta-llama/llama-3.3-70b-instruct (OpenRouter)";
          logger.info(`[ChatGptOutreach] Successfully generated outreach via OpenRouter (${usedModel})`);
        } else {
          const errText = await orRes.text();
          logger.warn(`[ChatGptOutreach] OpenRouter returned HTTP ${orRes.status}: ${errText}. Attempting fallback...`);
        }
      } catch (orErr: any) {
        logger.warn(`[ChatGptOutreach] OpenRouter connection failed: ${orErr.message}. Attempting fallback...`);
      }
    }

    // 2. Secondary: Groq OpenAI GPT OSS 120B
    if (!generatedBody && process.env.GROQ_API_KEY) {
      try {
        const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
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
            temperature: 0.7,
          }),
          signal: AbortSignal.timeout(20000),
        });

        if (groqRes.ok) {
          const groqData = await groqRes.json();
          generatedBody = groqData.choices?.[0]?.message?.content?.trim() || "";
          usedModel = "openai/gpt-oss-120b (Groq Fallback)";
          logger.info(`[ChatGptOutreach] Successfully generated outreach via ${usedModel}`);
        }
      } catch (groqErr: any) {
        logger.warn(`[ChatGptOutreach] Groq fallback error: ${groqErr.message}`);
      }
    }

    // 3. Fallback 2: OpenAI ChatGPT (if configured and quota available)
    if (!generatedBody && process.env.OPENAI_API_KEY) {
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
            temperature: 0.7,
          }),
          signal: AbortSignal.timeout(30000),
        });

        if (openAiRes.ok) {
          const aiData = await openAiRes.json();
          generatedBody = aiData.choices?.[0]?.message?.content?.trim() || "";
          usedModel = process.env.OPENAI_MODEL || "gpt-4o";
        }
      } catch (openAiErr: any) {
        logger.warn(`[ChatGptOutreach] OpenAI connection failed: ${openAiErr.message}`);
      }
    }

    // 4. Fallback 3: Cohere Command R Plus (enterprise multilingual)
    if (!generatedBody && process.env.COHERE_API_KEY) {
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
            temperature: 0.7,
          }),
          signal: AbortSignal.timeout(20000),
        });

        if (cohereRes.ok) {
          const cohereData = await cohereRes.json();
          generatedBody = cohereData.message?.content?.[0]?.text?.trim() || "";
          usedModel = "command-r-plus-08-2024 (Cohere Fallback)";
          logger.info(`[ChatGptOutreach] Successfully generated outreach via ${usedModel}`);
        }
      } catch (cohereErr: any) {
        logger.warn(`[ChatGptOutreach] Cohere fallback error: ${cohereErr.message}`);
      }
    }

    // 5. Fallback 4: Gemini API
    if (!generatedBody && process.env.GEMINI_API_KEY) {
      try {
        const { GoogleGenAI } = await import("@google/genai");
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        const fallbackRes = await (ai as any).models.generateContent({
          model: "gemini-3.8-flash",
          contents: `${systemPrompt}\n\nTask:\n${userPrompt}`,
        });
        generatedBody = fallbackRes.text?.trim() || "";
        usedModel = "gemini-3.8-flash (Gemini Fallback)";
        logger.info(`[ChatGptOutreach] Successfully generated pitch via fallback model: ${usedModel}`);
      } catch (fbErr: any) {
        logger.warn(`[ChatGptOutreach] Fallback generation error: ${fbErr.message}`);
      }
    }

    if (!generatedBody) {
      throw new Error(
        "تولید پیام هوشمند ناموفق بود. لطفاً اتصال اینترنت یا کلیدهای هوش مصنوعی را بررسی نمایید."
      );
    }

    const subject = hasWebsite
      ? (isFa ? `طرح تحول و ارتقای وب‌سایت برای ${businessName}` : `Digital modernizing concept for ${businessName}`)
      : (isFa ? `طرح پیشنهادی اختصاصی وب‌سایت برای ${businessName}` : `Bespoke digital presence proposal for ${businessName}`);

    // Store in OutreachDraft
    const cleanedBody = stripWebsiteUrls(generatedBody);
    const draft = await prisma.outreachDraft.create({
      data: {
        opportunityId: opp.id,
        channel,
        language: langObj.code,
        subject,
        body: cleanedBody,
        status: "DRAFT",
        generatedBy: usedModel || "OPENROUTER_LLAMA3",
        responseNotes: `Generated via ${usedModel} in ${langObj.name} grounded in business discovery. Target: ${recipientContact || "Pending confirmation"}`,
      },
    });

    await prisma.activity.create({
      data: {
        opportunityId: opp.id,
        type: "OUTREACH_DRAFT_CREATED",
        description: `پیام هوشمند به زبان ${langObj.name} آماده شد.`,
        metadata: {
          draftId: draft.id,
          model: usedModel,
          language: langObj.code,
          recipientContact,
        },
      },
    }).catch(() => {});

    return {
      draftId: draft.id,
      opportunityId: opp.id,
      targetLanguage: langObj.code,
      targetLanguageName: langObj.name,
      channel,
      recipientContact,
      subject,
      body: generatedBody,
    };
  }

  /**
   * Approves and dispatches the outreach message to the business's direct WhatsApp
   * and notifies the admin.
   */
  async approveAndSendOutreach(
    opportunityId: string,
    options?: {
      customMessage?: string;
      draftId?: string;
    }
  ): Promise<{
    success: boolean;
    recipientPhone?: string;
    channel: string;
    messageSent: string;
    error?: string;
  }> {
    const opp = await prisma.opportunity.findUnique({
      where: { id: opportunityId },
      include: {
        businessLead: true,
        projectListing: true,
        contacts: true,
        outreachDrafts: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });

    if (!opp) {
      return { success: false, channel: "UNKNOWN", messageSent: "", error: "Opportunity not found" };
    }

    const b = opp.businessLead;

    // Resolve target message: either customMessage, existing draft, or generate on the fly
    let messageToSend = options?.customMessage;
    if (!messageToSend && opp.outreachDrafts?.[0]?.body) {
      messageToSend = opp.outreachDrafts[0].body;
    }

    if (!messageToSend) {
      const generated = await this.generateOutreach(opportunityId);
      messageToSend = generated.body;
    }

    // Resolve target phone
    let rawPhone =
      b?.whatsappPhone ||
      b?.phone ||
      opp.contacts.find((c) => c.type === "WHATSAPP")?.value ||
      opp.contacts.find((c) => c.type === "PHONE")?.value ||
      opp.primaryContactValue;

    if (!rawPhone) {
      return {
        success: false,
        channel: "WHATSAPP",
        messageSent: messageToSend,
        error: "شماره تلفن یا واتساپ برای این کسب‌وکار یافت نشد.",
      };
    }

    const cleanPhone = rawPhone.replace(/[^0-9]/g, "");

    logger.info(`[ChatGptOutreach] 🚀 Dispatching approved outreach to +${cleanPhone} for "${opp.title}"...`);

    // 1. Send via WhatsApp to client
    const sendRes = await whatsappClient.sendTextMessage(cleanPhone, messageToSend);
    if (!sendRes.success) {
      return {
        success: false,
        recipientPhone: cleanPhone,
        channel: "WHATSAPP",
        messageSent: messageToSend,
        error: `خطا در ارسال پیام واتساپ: ${sendRes.error}`,
      };
    }

    // 2. Update Opportunity & Draft Status
    await prisma.opportunity.update({
      where: { id: opp.id },
      data: {
        status: "CONTACTED_MANUALLY",
        lastSeenAt: new Date(),
      },
    });

    if (opp.outreachDrafts?.[0]) {
      await prisma.outreachDraft.update({
        where: { id: opp.outreachDrafts[0].id },
        data: {
          status: "SENT_MANUALLY",
          manuallySentAt: new Date(),
        },
      });
    }

    // 3. Log Activity
    await prisma.activity.create({
      data: {
        opportunityId: opp.id,
        type: "OUTREACH_LOGGED",
        description: `پیام اولیه هوشمند توسط هوش مصنوعی چت‌جی‌پی‌تی با موفقیت به واتساپ کارفرما (+${cleanPhone}) ارسال شد.`,
        metadata: {
          recipientPhone: cleanPhone,
          messageId: sendRes.messageId,
          timestamp: new Date().toISOString(),
        },
      },
    });

    // 4. Send Confirmation Alert to Admin
    const adminPhone = process.env.WHATSAPP_RECIPIENT_PHONE || "989339455473";
    const adminConfirmationText = `✅ *پیام اولیه با موفقیت برای کارفرما ارسال شد!*
━━━━━━━━━━━━━━━━━━━━
🏢 *کسب‌وکار:* ${opp.title}
📍 *موقعیت:* ${opp.city || "—"}، ${opp.countryName || "جهانی"}
📞 *شماره واتساپ کارفرما:* +${cleanPhone}

📝 *متن پیام ارسال‌شده (چت‌جی‌پی‌تی):*
"${messageToSend}"

⏳ *وضعیت مکالمه:*
سامانه اکنون منتظر پاسخ کارفرما می‌ماند. به محض ارسال اولین پاسخ از سوی کارفرما، هوش مصنوعی مکالمه را متوقف کرده و بلافاصله به شما اطلاع می‌دهد تا خودتان شخصاً ادامه مذاکره را در دست بگیرید.
━━━━━━━━━━━━━━━━━━━━`;

    await whatsappClient.sendTextMessage(adminPhone, adminConfirmationText).catch((err) => {
      logger.warn(`[ChatGptOutreach] Admin confirmation alert error: ${err.message}`);
    });

    return {
      success: true,
      recipientPhone: cleanPhone,
      channel: "WHATSAPP",
      messageSent: messageToSend,
    };
  }

  /**
   * Handles an incoming message from a client, silences AI auto-reply,
   * updates the opportunity status to REPLIED, and immediately alerts the admin on WhatsApp.
   */
  async handleIncomingReply(fromPhone: string, replyText: string): Promise<boolean> {
    const cleanFrom = fromPhone.replace(/[^0-9]/g, "");
    if (!cleanFrom || cleanFrom.length < 5) return false;

    // Filter out automated WhatsApp business greetings, out-of-office, or empty junk
    const autoCheck = detectAutomatedResponse({
      from: cleanFrom,
      body: replyText,
    });

    if (autoCheck.isAutomated) {
      logger.info(
        `[ChatGptOutreach] 🤖 Suppressed automated WhatsApp message from +${cleanFrom}: "${replyText}" (Reason: ${autoCheck.reason})`
      );
      return false;
    }

    logger.info(`[ChatGptOutreach] 📩 Incoming client message detected from +${cleanFrom}: "${replyText}"`);

    // Look for matching Opportunity in database
    const opp = await prisma.opportunity.findFirst({
      where: {
        OR: [
          { businessLead: { phone: { contains: cleanFrom } } },
          { businessLead: { whatsappPhone: { contains: cleanFrom } } },
          { contacts: { some: { value: { contains: cleanFrom } } } },
          { primaryContactValue: { contains: cleanFrom } },
        ],
      },
      include: {
        businessLead: true,
        projectListing: true,
      },
      orderBy: { lastSeenAt: "desc" },
    });

    const adminPhone = process.env.WHATSAPP_RECIPIENT_PHONE || "989339455473";

    // If matching opportunity found:
    if (opp) {
      await prisma.opportunity.update({
        where: { id: opp.id },
        data: {
          status: "REPLIED",
          lastSeenAt: new Date(),
        },
      });

      await prisma.activity.create({
        data: {
          opportunityId: opp.id,
          type: "OUTREACH_LOGGED",
          description: `پاسخ از کارفرما دریافت شد: "${replyText}"`,
          metadata: { fromPhone: cleanFrom, replyText, receivedAt: new Date().toISOString() },
        },
      });

      const alertMessage = `🚨 *پاسخ کارفرما دریافت شد! (ادامه گفتگو با شما)*
━━━━━━━━━━━━━━━━━━━━
🏢 *نام کسب‌وکار:* ${opp.title}
📍 *موقعیت:* ${opp.city || "—"}، ${opp.countryName || "جهانی"}
📞 *شماره تماس کارفرما:* +${cleanFrom}

💬 *متن پاسخ کارفرما:*
"${replyText}"

🛑 *توقف خودکار هوش مصنوعی:*
هوش مصنوعی مکالمه را متوقف کرده است تا بتوانید شخصاً پاسخ دهید و مذاکره نهایی قرارداد را انجام دهید.

🔗 *مشاهده پرونده در سامانه:*
http://localhost:3000/opportunities/${opp.id}
━━━━━━━━━━━━━━━━━━━━`;

      await whatsappClient.sendTextMessage(adminPhone, alertMessage);
      return true;
    } else {
      // General incoming message from unknown/external number
      const generalAlert = `🔔 *پیام جدید در واتساپ از شماره +${cleanFrom}:*
"${replyText}"

(این شماره مستقیماً به پرونده‌های ثبت‌شده متصل نبود، لطفاً بررسی نمایید.)`;
      await whatsappClient.sendTextMessage(adminPhone, generalAlert);
      return false;
    }
  }
}

export const chatGptOutreachService = new ChatGptOutreachService();
export default chatGptOutreachService;
