import prisma from "@/lib/db/prisma";

export interface GenerateDraftOptions {
  leadId: string;
  channel: "EMAIL" | "CONTACT_FORM" | "LINKEDIN";
  language: "fa" | "en" | "de" | "fr" | "ar";
  tone?: "consultative" | "concise" | "formal";
}

export async function createOutreachDraft(options: GenerateDraftOptions) {
  const lead = await prisma.lead.findUnique({
    where: { id: options.leadId },
    include: {
      audits: {
        where: { status: "COMPLETED" },
        orderBy: { completedAt: "desc" },
        take: 1,
      },
    },
  });

  if (!lead) {
    throw new Error("Lead not found");
  }

  // Mandatory compliance check: suppression list
  if (lead.isDoNotContact || lead.leadStatus === "DO_NOT_CONTACT") {
    throw new Error("SUPPRESSION_BLOCKED: این کسب‌وکار در لیست عدم تماس (Do Not Contact) قرار دارد و تولید پیام برای آن مجاز نیست.");
  }

  const latestAudit = lead.audits[0] || null;
  const tone = options.tone || "consultative";
  const channel = options.channel;
  const lang = options.language;

  let subject = "";
  let body = "";

  // Template generation when AI is offline or requested
  if (lang === "fa") {
    if (channel === "EMAIL") {
      subject = `ایده‌هایی برای توسعه و بهینه‌سازی حضور آنلاین ${lead.name}`;
      body = `با سلام و احترام خدمت مدیریت محترم ${lead.name}،

من از تیم مهندسی وب و راهکارهای دیجیتال «اوروم‌سیما (UrumSima)» مزاحم شما می‌شوم. 

طی بررسی‌های صورت گرفته بر روی فعالیت‌های تجاری شما در ${lead.city}، متوجه ظرفیت‌های ارزشمند کسب‌وکار شما شدیم. ${
        lead.websiteUrl
          ? `وب‌سایت فعلی شما (${lead.websiteUrl}) پتانسیل فوق‌العاده‌ای برای ارتقا دارد. در یک ارزیابی اولیه، مواردی از جمله ${
              latestAudit?.technicalScore && latestAudit.technicalScore < 70
                ? "سرعت بارگذاری و ساختار ریسپانسیو موبایل"
                : "بهینه‌سازی تجربه کاربری و سئو"
            } مشاهده شد که با رفع آن‌ها می‌توان نرخ تبدیل بازدیدکنندگان به مشتریان واقعی را به طور چشمگیری افزایش داد.`
          : "در حال حاضر وب‌سایت مستقلی برای کسب‌وکار شما ثبت نشده است؛ داشتن یک وب‌سایت مدرن و واکنش‌گرا می‌تواند به عنوان یک شعبه ۲۴ ساعته، محصولات و خدمات شما را به طیف وسیع‌تری از مشتریان معرفی کند."
      }

خوشحال می‌شویم در یک گفتگوی کوتاه چند دقیقه‌ای، راهکارهای اختصاصی و نمونه‌کارهای مرتبط اوروم‌سیما را با شما به اشتراک بگذاریم.

با احترام فراوان،
تیم توسعه کسب‌وکار اوروم‌سیما (UrumSima)
info@urumsima.com`;
    } else if (channel === "CONTACT_FORM") {
      body = `با سلام و احترام خدمت تیم محترم ${lead.name}،
پیرو بررسی فعالیت‌های موفق شما در حوزه ${lead.city}، مایلیم پیشنهاداتی در زمینه بازطراحی و ارتقای وب‌سایت به منظور افزایش فروش آنلاین و جذب مشتریان بین‌المللی خدمتتان ارائه دهیم. در صورت تمایل لطفا تمایل خود را جهت ارسال پروپوزال اعلام فرمایید.
تیم اوروم‌سیما (UrumSima)`;
    } else {
      body = `درود بر شما،
فعالیت‌های ارزشمند ${lead.name} در ${lead.city} را دنبال می‌کردم. ما در اوروم‌سیما به کسب‌وکارهای در حال توسعه کمک می‌کنیم تا با وب‌سایت‌های مدرن، سریع و بهینه‌شده، فروش و اعتبار برند خود را متحول کنند. مشتاقم ارتباط داشته باشیم.`;
    }
  } else if (lang === "de") {
    subject = `Potenzial zur Optimierung des Webauftritts von ${lead.name}`;
    body = `Sehr geehrte Damen und Herren bei ${lead.name},

wir haben Ihren geschätzten Betrieb in ${lead.city} im Rahmen unserer Marktbeobachtung aufmerksam wahrgenommen.

${
  lead.websiteUrl
    ? `Bei der Analyse Ihrer Website (${lead.websiteUrl}) sind uns wertvolle Ansatzpunkte aufgefallen, um Ladezeiten, mobile Nutzerführung und Suchmaschinenplatzierungen gezielt zu optimieren.`
    : "Bislang konnten wir keine moderne Webpräsenz für Ihr Unternehmen finden. Ein zeitgemäßer digitaler Auftritt eröffnet Ihnen erhebliche Vorteile bei der Neukundengewinnung."
}

Als Agentur für moderne Webentwicklung und Digitalstrategie (UrumSima) unterstützen wir Unternehmen dabei, Besucher in messbare Kundenanfragen zu verwandeln.

Gerne stellen wir Ihnen unverbindlich konkrete Ansätze vor.

Mit freundlichen Grüßen,
Ihr UrumSima Team`;
  } else {
    // English default
    subject = `Opportunities to modernize the digital presence of ${lead.name}`;
    body = `Dear ${lead.name} Team,

We came across your business in ${lead.city} and were impressed by your market presence.

${
  lead.websiteUrl
    ? `After reviewing your website (${lead.websiteUrl}), we identified key areas where modern UI design, faster performance, and SEO optimization could significantly boost client conversions.`
    : "We noticed that you currently do not have a dedicated corporate website. A bespoke, modern web presence would help you capture more inbound customers and showcase your services 24/7."
}

At UrumSima, we specialize in high-performance websites and custom digital solutions. We would love to share a few actionable ideas with your team.

Best regards,
UrumSima Business Development Team`;
  }

  const draft = await prisma.outreachDraft.create({
    data: {
      leadId: lead.id,
      channel,
      language: lang,
      subject: subject || undefined,
      body,
      status: "DRAFT",
      generatedBy: "TEMPLATE",
    },
  });

  await prisma.activity.create({
    data: {
      leadId: lead.id,
      type: "OUTREACH_DRAFT_CREATED",
      description: `پیش‌نویس پیام ${channel} به زبان ${lang} آماده شد.`,
      metadata: { draftId: draft.id, channel, language: lang },
    },
  });

  return draft;
}

export async function updateDraftStatus(
  draftId: string,
  newStatus: "DRAFT" | "REVIEWED" | "SENT_MANUALLY" | "REPLIED" | "OPTED_OUT",
  notes?: string
) {
  const draft = await prisma.outreachDraft.update({
    where: { id: draftId },
    data: {
      status: newStatus,
      reviewedAt: newStatus === "REVIEWED" ? new Date() : undefined,
      manuallySentAt: newStatus === "SENT_MANUALLY" ? new Date() : undefined,
      responseNotes: notes,
    },
    include: { lead: true },
  });

  // If opted out, automatically mark lead as DO_NOT_CONTACT
  if (newStatus === "OPTED_OUT") {
    await prisma.lead.update({
      where: { id: draft.leadId },
      data: {
        isDoNotContact: true,
        leadStatus: "DO_NOT_CONTACT",
      },
    });
  } else if (newStatus === "SENT_MANUALLY") {
    await prisma.lead.update({
      where: { id: draft.leadId },
      data: {
        leadStatus: "CONTACTED_MANUALLY",
      },
    });
  }

  return draft;
}

