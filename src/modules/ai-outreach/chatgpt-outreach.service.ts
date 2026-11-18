import prisma from "@/lib/db/prisma";
import logger from "@/lib/logger";
import { whatsappClient } from "@/modules/project-discovery/notifications/whatsapp-client";
import { USER_PROFILE } from "@/config/user-profile";
import { stripWebsiteUrls } from "./business-outreach-engine";
import { detectBusinessNiche } from "./niche-personalization";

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
   * Maps country code to target native language and readable name
   */
  resolveTargetLanguage(countryCode?: string | null): { code: string; name: string } {
    const code = (countryCode || "").toUpperCase().trim();

    switch (code) {
      case "DE":
      case "AT":
      case "CH":
        return { code: "de", name: "آلمانی (Deutsch)" };

      case "RU":
      case "KZ":
      case "BY":
      case "KG":
      case "UZ":
        return { code: "ru", name: "روسی (Русский)" };

      case "AE":
      case "SA":
      case "QA":
      case "OM":
      case "KW":
      case "BH":
      case "EG":
      case "MA":
        return { code: "ar", name: "عربی (العربية)" };

      case "IR":
        return { code: "fa", name: "فارسی (Persian)" };

      case "ES":
      case "MX":
      case "AR":
      case "CO":
      case "CL":
      case "PE":
        return { code: "es", name: "اسپانیایی (Español)" };

      case "FR":
        return { code: "fr", name: "فرانسوی (Français)" };

      case "IT":
        return { code: "it", name: "ایتالیایی (Italiano)" };

      case "PT":
      case "BR":
        return { code: "pt", name: "پرتغالی (Português)" };

      case "NL":
        return { code: "nl", name: "هلندی (Nederlands)" };

      case "US":
      case "GB":
      case "CA":
      case "AU":
      case "NZ":
      case "IE":
      default:
        return { code: "en", name: "انگلیسی (English)" };
    }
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

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error("OPENAI_API_KEY is not configured in environment variables.");
    }

    const b = opp.businessLead;
    const prj = opp.projectListing;
    const latestGemini = opp.analyses[0];
    const geminiData = latestGemini?.structuredResult as any;

    const langObj = options?.forceLanguage
      ? { code: options.forceLanguage, name: options.forceLanguage }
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

    const location = [opp.city, opp.countryName].filter(Boolean).join(", ");

    const geminiSummary = geminiData?.businessSummary || latestGemini?.businessSummary || "";
    const geminiReasons = Array.isArray(geminiData?.opportunityReasons)
      ? geminiData.opportunityReasons.join("; ")
      : "";
    const geminiServices = Array.isArray(geminiData?.recommendedServices)
      ? geminiData.recommendedServices.join(", ")
      : "Custom Web Application, High-Converting UI/UX, SEO";

    const isFa = langObj.code === "fa";
    const companyName = isFa
      ? "شرکت فناوری و توسعه نرم‌افزار اروم‌سیما (UrumSima)"
      : "UrumSima Technologies";
    const senderName = isFa ? "پارسا رحمانی" : "Parsa Rahmani";
    const senderTitle = isFa ? "مدیر فنی و مهندس ارشد نرم‌افزار" : "Technical Lead & Senior Software Engineer";

    const systemPrompt = `You are ${senderName}, ${senderTitle} at ${companyName}.
You are writing a direct, warm, professional first outreach message to a real business or client at "${businessName}" in ${location}.
The message MUST be written 100% fluently and exclusively in the target language: ${langObj.name} (language code: ${langObj.code}).

CRITICAL PRODUCT & SERVICE PERSONALIZATION MANDATE (MANDATORY):
- You MUST explicitly talk about and praise the SPECIFIC products and services offered by this business!
- E.g. If this is a shoe store or footwear brand: You MUST specifically praise their shoes, footwear designs, leather quality, comfort, and craftsmanship (e.g. in Persian: "کفش‌های بسیار باکیفیت و خوش‌دوختی دارید و واقعاً کیفیت متریال چرم و دوخت کارتان ستودنی است").
- E.g. If restaurant/cafe: praise their delicious dishes, authentic recipes, and welcoming dining atmosphere.
- E.g. If dental/clinic: praise patient care, painless treatments, and clinic hygiene.
- E.g. If auto repair: praise vehicle diagnostics and mechanic expertise.
- E.g. If construction/architecture: praise architectural design, structural quality, and modern finishes.
- For any other business: Identify their core product or service and authentically admire THAT concrete product or craftsmanship!
- NEVER EVER send a generic message like "I saw your business and you do great work in the industry". Talk directly about their actual offerings!

CRITICAL HUMAN-LIKE & VALUE PROPOSITION RULES:
1. Sounds 100% human, courteous, and authentic. Absolutely NO automated marketing clichés, robotic hype words, or pushy sales jargon.
2. Value-First: Show that you genuinely took time to research their business in ${location} and admire their ${nicheInfo.productFocus}.
3. Tailored Context:
   ${
     hasWebsite
       ? `- The business has a website (${websiteUrl}). Mention that while reviewing their digital presence, you spotted practical opportunities to boost mobile speed, UX flow, and client conversions.`
       : `- The business currently does NOT have a dedicated corporate website. Emphasize how having a modern, fast, bespoke website will act as a 24/7 digital showcase for their ${nicheInfo.productFocus} to capture clients in ${location} and project top-tier credibility.`
   }
4. Free Prototype Offer:
   - Explicitly offer: "I can design and develop an initial live preview prototype of your new website completely for FREE with zero commitment, tailored specifically to highlight your ${nicheInfo.productFocus}. If you like it, we can discuss launching it together."
5. Professional Signature:
   ${senderName}
   ${senderTitle} - ${companyName}
   Email: ${USER_PROFILE.email}
   WhatsApp: ${USER_PROFILE.whatsapp}

CRITICAL MANDATE - NO WEBSITE URLS:
- DO NOT INCLUDE ANY WEBSITE URL, LINK, OR DOMAIN ADDRESS ANYWHERE IN THE MESSAGE OR SIGNATURE (do NOT write urumsima.com or any website URL).
${options?.customInstructions ? `Additional user instructions: ${options.customInstructions}` : ""}`;

    const userPrompt = `Target Business Context:
Business Name: ${businessName}
Niche Archetype: ${nicheInfo.niche} (${nicheInfo.productFocus})
Sector: ${category}
Location: ${location}
Target Channel: ${channel}
Language: ${langObj.name}

MANDATORY: Speak specifically about their real products/services (${nicheInfo.productFocus})! Mention how high quality their offerings are (like praising shoes and leather quality for a shoe store). Offer the free live prototype tailored to those specific offerings!`;

    logger.info(
      `[ChatGptOutreach] Generating outreach via ${process.env.OPENAI_MODEL || "gpt-4o"} for "${businessName}" in ${langObj.name}...`
    );

    let generatedBody = "";
    let usedModel = process.env.OPENAI_MODEL || "gpt-4o";

    // 1. Try OpenAI ChatGPT
    try {
      const openAiRes = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: usedModel,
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
      } else {
        const errText = await openAiRes.text();
        logger.warn(`[ChatGptOutreach] OpenAI returned HTTP ${openAiRes.status}: ${errText}. Attempting fallback...`);
      }
    } catch (openAiErr: any) {
      logger.warn(`[ChatGptOutreach] OpenAI connection failed: ${openAiErr.message}. Attempting fallback...`);
    }

    // 2. Fallback 1: Groq OpenAI GPT OSS 120B (ultra-fast, active, OpenAI architecture)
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
          usedModel = "openai/gpt-oss-120b (High-Performance Fallback)";
          logger.info(`[ChatGptOutreach] Successfully generated outreach via ${usedModel}`);
        }
      } catch (groqErr: any) {
        logger.warn(`[ChatGptOutreach] Groq fallback error: ${groqErr.message}`);
      }
    }

    // 3. Fallback 2: Cohere Command R Plus (enterprise multilingual)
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

    // 4. Fallback 3: Gemini API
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
      ? `Digital modernizing concept for ${businessName}`
      : `Bespoke digital presence proposal for ${businessName}`;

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
        generatedBy: "CHATGPT_4O",
        responseNotes: `Generated by ChatGPT (gpt-4o) in ${langObj.name} grounded in Gemini analysis. Target: ${recipientContact || "Pending confirmation"}`,
      },
    });

    await prisma.activity.create({
      data: {
        opportunityId: opp.id,
        type: "OUTREACH_DRAFT_CREATED",
        description: `پیام هوشمند چت‌جی‌پی‌تی به زبان ${langObj.name} آماده شد.`,
        metadata: {
          draftId: draft.id,
          model: process.env.OPENAI_MODEL || "gpt-4o",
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
    const adminPhone = process.env.WHATSAPP_RECIPIENT_PHONE || "989001406844";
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

    const adminPhone = process.env.WHATSAPP_RECIPIENT_PHONE || "989001406844";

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
