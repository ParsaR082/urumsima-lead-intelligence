import prisma from "@/lib/db/prisma";
import {
  getOutreachSettings,
  buildExactRootMessageFa,
  buildExactRootMessageEnFallback,
} from "@/config/outreach-settings";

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

  const recipientName = prj?.clientDisplayName || bLead?.tradingName || bLead?.legalName || opp.title;

  if (lang === "fa") {
    subject = `پیشنهاد همکاری با ${opp.title} - تیم اروم‌سیما`;
    body = buildExactRootMessageFa(recipientName);
  } else {
    subject = `Collaboration Proposal for ${opp.title} - UrumSima Team`;
    body = buildExactRootMessageEnFallback(recipientName);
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
  let body = `با سلام و احترام،\nتیم اروم‌سیما آماده ارائه خدمات بهسازی وب‌سایت و حضور آنلاین برای ${lead.name} می‌باشد.`;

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
