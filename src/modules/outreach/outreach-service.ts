import prisma from "@/lib/db/prisma";

export interface GenerateDraftOptions {
  leadId?: string;
  opportunityId?: string;
  channel?: "EMAIL" | "PROPOSAL" | "CONTACT_FORM" | "LINKEDIN";
  language?: "fa" | "en" | "de" | "fr" | "ar";
  tone?: "consultative" | "concise" | "formal";
}

export async function createOpportunityOutreachDraft(options: {
  opportunityId: string;
  channel?: "EMAIL" | "PROPOSAL" | "CONTACT_FORM" | "LINKEDIN";
  language?: "fa" | "en" | "de" | "fr" | "ar";
  tone?: "consultative" | "concise" | "formal";
}) {
  const opp = await prisma.opportunity.findUnique({
    where: { id: options.opportunityId },
    include: {
      businessLead: true,
      projectListing: true,
      audits: {
        where: { status: "COMPLETED" },
        orderBy: { completedAt: "desc" },
        take: 1,
      },
    },
  });

  if (!opp) {
    throw new Error("Opportunity not found");
  }

  if (opp.isDoNotContact || opp.status === "DO_NOT_CONTACT") {
    throw new Error("SUPPRESSION_BLOCKED: این پرونده در لیست عدم تماس (Do Not Contact) یا اعتراض GDPR Art. 21 قرار دارد و تولید پیام برای آن مجاز نیست.");
  }

  const oppTags = Array.isArray(opp.tags) ? (opp.tags as string[]) : [];
  if (opp.status === "ARCHIVED" || oppTags.includes("EXCLUDE_FROM_GERMAN_SALES")) {
    throw new Error("SALES_EXCLUDED_BLOCKED: این پرونده به دلیل عدم تطابق جغرافیایی یا کیفی در وضعیت آرشیو قرار دارد و تولید پیام بازاریابی برای آن مسدود است.");
  }

  const isProject = opp.type === "PROJECT_LISTING" || opp.type === "PROCUREMENT_NOTICE";
  const channel = options.channel || (isProject ? "PROPOSAL" : "EMAIL");
  const lang = options.language || "fa";
  const bLead = opp.businessLead;
  const prj = opp.projectListing;
  const latestAudit = opp.audits[0] || null;

  let subject = "";
  let body = "";

  if (isProject) {
    // Project Proposal Template
    const skillsList = Array.isArray(prj?.requiredSkills) ? (prj?.requiredSkills as string[]).join(", ") : "Next.js, React, Node.js";
    if (lang === "fa") {
      subject = `پروپوزال فنی و معماری نرم‌افزار برای: ${opp.title}`;
      body = `با سلام و احترام،
تیم مهندسی و توسعه نرم‌افزار «اوروم‌سیما (UrumSima)» مشخصات و نیازمندی‌های پروژه «${opp.title}» را با دقت بررسی نمود.

ما تیمی از متخصصان ارشد در حوزه ${skillsList} هستیم و تجربه موفقی در پیاده‌سازی سامانه‌های مقیاس‌پذیر، پرفورمنس بالا و طراحی رابط‌های کاربری مدرن داریم.

رویکرد پیشنهادی ما برای این پروژه:
۱. معماری مدرن و تایپ‌سیف: استفاده از پشته پیشرفته Next.js / TypeScript / React جهت بالاترین سرعت و سئو
۲. تضمین کیفیت و امنیت: تست‌های خودکار، بهینه‌سازی سرعت بارگذاری و پیاده‌سازی استانداردهای امنیتی
۳. زمان‌بندی شفاف: تحویل فازبندی‌شده به همراه دموهای هفتگی و پشتیبانی فنی مداوم

خوشحال می‌شویم در مورد مایلستون‌ها، جزئیات فنی و بودجه گفتگویی داشته باشیم.

با احترام،
تیم توسعه فنی اوروم‌سیما (UrumSima)
info@urumsima.com`;
    } else if (lang === "de") {
      subject = `Technischer Projektvorschlag: ${opp.title}`;
      body = `Sehr geehrte Damen und Herren,

wir haben die Ausschreibung bzw. Projektanforderung für "${opp.title}" sorgfältig analysiert.

Als Agentur für moderne Webtechnologien und Softwarearchitektur (UrumSima) verfügen wir über umfangreiche Projekterfahrung mit ${skillsList}.

Unser empfohlener Umsetzungsansatz:
1. Moderne Architektur: Entwicklung mit Next.js, TypeScript und performanten APIs
2. Zuverlässigkeit & Qualität: Automatisierte Tests, saubere Dokumentation und Mobile-First-Design
3. Transparente Meilensteine: Strukturierte Zwischenabnahmen und agile Kommunikation

Wir freuen uns darauf, die technischen Details und Meilensteine unverbindlich mit Ihnen abzustimmen.

Mit freundlichen Grüßen,
UrumSima Engineering Team
info@urumsima.com`;
    } else {
      subject = `Technical Proposal & Architecture: ${opp.title}`;
      body = `Dear Team,

We reviewed your project requirements for "${opp.title}" and are excited to submit our proposal.

UrumSima is an elite web engineering team specializing in ${skillsList}, full-stack web applications, and enterprise systems.

Key Highlights of Our Approach:
1. High-Performance Architecture: Built on Next.js, modern React, and clean API design
2. Rigorous Code Quality: Automated testing, strong security standards, and responsive UI
3. Clear Delivery Milestones: Agile sprints with regular progress demonstrations

We would welcome the opportunity to discuss your timeline, milestones, and deliverables in detail.

Best regards,
UrumSima Technical Team
info@urumsima.com`;
    }
  } else {
    // Business Lead Outreach Template
    if (lang === "fa") {
      subject = `ایده‌هایی برای توسعه و بهینه‌سازی حضور آنلاین ${opp.title}`;
      body = `با سلام و احترام خدمت مدیریت محترم ${opp.title}،

من از تیم مهندسی وب و راهکارهای دیجیتال «اوروم‌سیما (UrumSima)» با شما ارتباط برقرار می‌کنم. 

طی بررسی‌های صورت گرفته بر روی فعالیت‌های تجاری شما در ${opp.city}، متوجه ظرفیت‌های ارزشمند کسب‌وکار شما شدیم. ${
        bLead?.officialWebsiteUrl
          ? `وب‌سایت فعلی شما (${bLead.officialWebsiteUrl}) پتانسیل فوق‌العاده‌ای برای ارتقا دارد. در یک ارزیابی اولیه، مواردی از جمله ${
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
    } else if (lang === "de") {
      subject = `Potenzial zur Optimierung des Webauftritts von ${opp.title}`;
      body = `Sehr geehrte Damen und Herren bei ${opp.title},

wir haben Ihren geschätzten Betrieb in ${opp.city} im Rahmen unserer Marktbeobachtung aufmerksam wahrgenommen.

${
  bLead?.officialWebsiteUrl
    ? `Bei der Analyse Ihrer Website (${bLead.officialWebsiteUrl}) sind uns wertvolle Ansatzpunkte aufgefallen, um Ladezeiten, mobile Nutzerführung und Suchmaschinenplatzierungen gezielt zu optimieren.`
    : "Bislang konnten wir keine moderne Webpräsenz für Ihr Unternehmen finden. Ein zeitgemäßer digitaler Auftritt eröffnet Ihnen erhebliche Vorteile bei der Neukundengewinnung."
}

Als Agentur für moderne Webentwicklung und Digitalstrategie (UrumSima) unterstützen wir Unternehmen dabei, Besucher in messbare Kundenanfragen zu verwandeln.

Gerne stellen wir Ihnen unverbindlich konkrete Ansätze vor.

Mit freundlichen Grüßen,
Ihr UrumSima Team`;
    } else {
      subject = `Opportunities to modernize the digital presence of ${opp.title}`;
      body = `Dear ${opp.title} Team,

We came across your business in ${opp.city} and were impressed by your market presence.

${
  bLead?.officialWebsiteUrl
    ? `After reviewing your website (${bLead.officialWebsiteUrl}), we identified key areas where modern UI design, faster performance, and SEO optimization could significantly boost client conversions.`
    : "We noticed that you currently do not have a dedicated corporate website. A bespoke, modern web presence would help you capture more inbound customers and showcase your services 24/7."
}

At UrumSima, we specialize in high-performance websites and custom digital solutions. We would love to share a few actionable ideas with your team.

Best regards,
UrumSima Business Development Team`;
    }
  }

  const draft = await prisma.outreachDraft.create({
    data: {
      opportunityId: opp.id,
      channel,
      language: lang,
      subject: subject || undefined,
      body,
      status: "DRAFT",
      generatedBy: "TEMPLATE",
      responseNotes:
        "LEGAL NOTICE: DRAFT ONLY under German UWG §7 and GDPR Art. 21. Does not constitute legal authorization to transmit. Direct commercial sending strictly requires documented prior consent or human review approval.",
    },
  });

  await prisma.activity.create({
    data: {
      opportunityId: opp.id,
      type: "OUTREACH_DRAFT_CREATED",
      description: `پیش‌نویس پیام ${channel} به زبان ${lang} آماده شد.`,
      metadata: { draftId: draft.id, channel, language: lang, isProject },
    },
  });

  return draft;
}

export async function createOutreachDraft(options: GenerateDraftOptions) {
  if (options.opportunityId) {
    return createOpportunityOutreachDraft({
      opportunityId: options.opportunityId,
      channel: options.channel,
      language: options.language,
      tone: options.tone,
    });
  }

  if (!options.leadId) {
    throw new Error("leadId or opportunityId is required");
  }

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

  if (lead.isDoNotContact || lead.leadStatus === "DO_NOT_CONTACT") {
    throw new Error("SUPPRESSION_BLOCKED: این کسب‌وکار در لیست عدم تماس (Do Not Contact) قرار دارد و تولید پیام برای آن مجاز نیست.");
  }

  const latestAudit = lead.audits[0] || null;
  const channel = options.channel || "EMAIL";
  const lang = options.language || "fa";

  let subject = `پیشنهاد توسعه و ارتقای وب‌سایت ${lead.name}`;
  let body = `با سلام و احترام،\nتیم اوروم‌سیما آماده ارائه خدمات بهسازی وب‌سایت و حضور آنلاین برای ${lead.name} می‌باشد.`;

  const draft = await prisma.outreachDraft.create({
    data: {
      leadId: lead.id,
      channel,
      language: lang,
      subject,
      body,
      status: "DRAFT",
      generatedBy: "TEMPLATE",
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
    include: { lead: true, opportunity: true },
  });

  // Handle suppression & status updates on Opportunity
  if (draft.opportunityId) {
    if (newStatus === "OPTED_OUT") {
      await prisma.opportunity.update({
        where: { id: draft.opportunityId },
        data: { isDoNotContact: true, status: "DO_NOT_CONTACT" },
      });
    } else if (newStatus === "SENT_MANUALLY") {
      await prisma.opportunity.update({
        where: { id: draft.opportunityId },
        data: { status: "CONTACTED_MANUALLY" },
      });
    }
  }

  // Handle suppression & status updates on legacy Lead
  if (draft.leadId) {
    if (newStatus === "OPTED_OUT") {
      await prisma.lead.update({
        where: { id: draft.leadId },
        data: { isDoNotContact: true, leadStatus: "DO_NOT_CONTACT" },
      });
    } else if (newStatus === "SENT_MANUALLY") {
      await prisma.lead.update({
        where: { id: draft.leadId },
        data: { leadStatus: "CONTACTED_MANUALLY" },
      });
    }
  }

  return draft;
}
