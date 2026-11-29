import { NextResponse } from "next/server";
import prisma from "@/lib/db/prisma";
import { resolveSourceMeta } from "@/lib/source-meta";
import { detectAutomatedResponse } from "@/modules/outreach/auto-reply-detector";

export const dynamic = "force-dynamic";

export interface ConversationReply {
  id: string;
  text: string;
  from: string;
  fromName?: string;
  receivedAt: string;
  channel: "WHATSAPP" | "EMAIL";
}

export interface ConversationItem {
  id: string;
  opportunityId?: string | null;
  leadId?: string | null;
  title: string;
  channel: "WHATSAPP" | "EMAIL";
  status: "REPLIED" | "SENT_MANUALLY" | "DRAFT" | string;
  hasReply: boolean;
  isSeen: boolean;
  sentAt: string;
  subject?: string | null;
  body: string;
  recipient: string;
  recipientName?: string | null;
  location: string;
  canonicalUrl?: string | null;
  sourceMeta: ReturnType<typeof resolveSourceMeta>;
  replies: ConversationReply[];
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const tab = searchParams.get("tab") || "all"; // "all" | "replied" | "whatsapp" | "email" | "draft"
    const search = searchParams.get("q")?.trim().toLowerCase();
    const limit = Math.min(300, Math.max(1, parseInt(searchParams.get("limit") || "150", 10)));

    // 1. Calculate overall global statistics across the DB
    const [totalDrafts, totalSent, totalReplied, totalWhatsApp, totalEmail] = await Promise.all([
      prisma.outreachDraft.count(),
      prisma.outreachDraft.count({
        where: { status: { in: ["SENT_MANUALLY", "REPLIED"] } },
      }),
      prisma.outreachDraft.count({
        where: { status: "REPLIED" },
      }),
      prisma.outreachDraft.count({
        where: {
          channel: "WHATSAPP",
          status: { in: ["SENT_MANUALLY", "REPLIED"] },
        },
      }),
      prisma.outreachDraft.count({
        where: {
          channel: "EMAIL",
          status: { in: ["SENT_MANUALLY", "REPLIED"] },
        },
      }),
    ]);

    // 2. Build where filter for list
    const where: any = {};

    if (tab === "replied") {
      where.status = "REPLIED";
    } else if (tab === "whatsapp") {
      where.channel = "WHATSAPP";
      where.status = { in: ["SENT_MANUALLY", "REPLIED"] };
    } else if (tab === "email") {
      where.channel = "EMAIL";
      where.status = { in: ["SENT_MANUALLY", "REPLIED"] };
    } else if (tab === "draft") {
      where.status = "DRAFT";
    } else if (tab === "all_with_drafts") {
      // Include all
    } else {
      // Default "all" tab: show all actual sent messages & client replies
      where.status = { in: ["SENT_MANUALLY", "REPLIED"] };
    }

    if (search) {
      where.OR = [
        { subject: { contains: search, mode: "insensitive" } },
        { body: { contains: search, mode: "insensitive" } },
        { opportunity: { title: { contains: search, mode: "insensitive" } } },
        { lead: { name: { contains: search, mode: "insensitive" } } },
        { responseNotes: { contains: search, mode: "insensitive" } },
      ];
    }

    const includeRelations = {
      opportunity: {
        include: {
          projectListing: true,
          businessLead: true,
          contacts: true,
          activities: {
            where: {
              OR: [
                { type: "OUTREACH_REPLY_RECEIVED" },
                { type: "OUTREACH_LOGGED" },
                { description: { contains: "پاسخ" } },
              ],
            },
            orderBy: { createdAt: "desc" as const },
          },
        },
      },
      lead: {
        include: {
          contacts: true,
          activities: {
            where: {
              OR: [
                { type: "OUTREACH_REPLY_RECEIVED" },
                { type: "OUTREACH_LOGGED" },
                { description: { contains: "پاسخ" } },
              ],
            },
            orderBy: { createdAt: "desc" as const },
          },
        },
      },
    };

    // 3. Fetch conversations ensuring all REPLIED items are guaranteed at top
    let drafts: any[] = [];

    if (tab === "all" || !tab) {
      const [repliedDrafts, sentDrafts] = await Promise.all([
        prisma.outreachDraft.findMany({
          where: { ...where, status: "REPLIED" },
          orderBy: [{ updatedAt: "desc" }, { createdAt: "desc" }],
          include: includeRelations,
        }),
        prisma.outreachDraft.findMany({
          where: { ...where, status: "SENT_MANUALLY" },
          orderBy: [
            { manuallySentAt: { sort: "desc", nulls: "last" } },
            { updatedAt: "desc" },
            { createdAt: "desc" },
          ],
          take: limit,
          include: includeRelations,
        }),
      ]);
      drafts = [...repliedDrafts, ...sentDrafts];
    } else {
      drafts = await prisma.outreachDraft.findMany({
        where,
        orderBy: [
          { manuallySentAt: { sort: "desc", nulls: "last" } },
          { updatedAt: "desc" },
          { createdAt: "desc" },
        ],
        take: limit,
        include: includeRelations,
      });
    }

    // 4. Format into clean messenger conversation objects
    const conversations: ConversationItem[] = drafts.map((draft) => {
      const opp = draft.opportunity;
      const lead = draft.lead;

      const title = opp?.title || lead?.name || "مخاطب بدون نام";
      const channel = (draft.channel === "WHATSAPP" ? "WHATSAPP" : "EMAIL") as "WHATSAPP" | "EMAIL";
      const status = draft.status;

      // Extract recipient contact
      let recipient = "";
      if (channel === "WHATSAPP") {
        recipient =
          opp?.businessLead?.whatsappPhone ||
          opp?.businessLead?.phone ||
          opp?.contacts?.find((c: any) => c.type === "WHATSAPP" || c.type === "PHONE")?.value ||
          lead?.whatsappPhone ||
          lead?.phone ||
          opp?.primaryContactValue ||
          "—";
      } else {
        recipient =
          opp?.businessLead?.email ||
          opp?.contacts?.find((c: any) => c.type === "EMAIL")?.value ||
          lead?.email ||
          opp?.primaryContactValue ||
          "—";
      }

      const recipientName =
        opp?.projectListing?.clientDisplayName ||
        opp?.businessLead?.tradingName ||
        opp?.businessLead?.legalName ||
        null;

      const locationParts = [
        opp?.city || lead?.city,
        opp?.countryName || lead?.countryName || opp?.countryCode || lead?.countryCode,
      ].filter(Boolean);
      const location = locationParts.length > 0 ? locationParts.join("، ") : "موقعیت بین‌المللی";

      const canonicalUrl =
        opp?.projectListing?.canonicalUrl ||
        opp?.projectListing?.originalUrl ||
        opp?.businessLead?.officialWebsiteUrl ||
        lead?.websiteUrl ||
        null;

      const sourceMeta = resolveSourceMeta(opp?.projectListing?.sourcePlatform, opp);

      // Extract client replies
      const replies: ConversationReply[] = [];

      // A. Replies from responseNotes (only if genuine client reply and not automated bot)
      if (draft.responseNotes && draft.responseNotes.trim().length > 0 && draft.status === "REPLIED") {
        let cleanText = draft.responseNotes.trim();
        const colonNewlineIndex = cleanText.indexOf(":\n");
        if (colonNewlineIndex !== -1 && colonNewlineIndex < 60) {
          cleanText = cleanText.slice(colonNewlineIndex + 2).trim();
        } else if (cleanText.startsWith("پاسخ دریافت شد")) {
          const firstLineBreak = cleanText.indexOf("\n");
          if (firstLineBreak !== -1) {
            cleanText = cleanText.slice(firstLineBreak + 1).trim();
          }
        }

        const autoCheck = detectAutomatedResponse({
          from: recipient,
          body: cleanText,
        });

        if (!autoCheck.isAutomated) {
          replies.push({
            id: `note-${draft.id}`,
            text: cleanText,
            from: recipient,
            fromName: recipientName || "کارفرما",
            receivedAt: draft.updatedAt.toISOString(),
            channel,
          });
        }
      }

      // B. Replies from Activities
      const allActivities = [...(opp?.activities || []), ...(lead?.activities || [])];
      for (const act of allActivities) {
        // Skip automated/suppressed bot replies
        if (
          act.type === "OUTREACH_AUTO_REPLY_SUPPRESSED" ||
          act.description.includes("خودکار") ||
          act.description.includes("فیلتر شده") ||
          act.description.includes("منشی غیرفعال")
        ) {
          continue;
        }

        const meta = (act.metadata || {}) as any;
        const isReply =
          act.type === "OUTREACH_REPLY_RECEIVED" ||
          Boolean(meta?.replyText) ||
          (act.description.includes("پاسخ جدید از کارفرما") && !act.description.includes("خودکار"));

        if (isReply) {
          const text = meta?.replyText || meta?.preview || act.description;
          const autoCheck = detectAutomatedResponse({
            from: meta?.from || meta?.fromPhone || recipient,
            body: text,
          });

          if (!autoCheck.isAutomated && !replies.some((r) => r.text.includes(text.slice(0, 40)))) {
            replies.push({
              id: act.id,
              text,
              from: meta?.from || meta?.fromPhone || recipient,
              fromName: meta?.fromName || recipientName || "کارفرما",
              receivedAt: meta?.receivedAt || act.createdAt.toISOString(),
              channel: meta?.fromPhone ? "WHATSAPP" : "EMAIL",
            });
          }
        }
      }

      const notes = draft.responseNotes || "";
      const hasReply = status === "REPLIED" || replies.length > 0;
      const isSeen = hasReply || notes.includes("[SEEN]") || notes.includes("[READ]");

      return {
        id: draft.id,
        opportunityId: draft.opportunityId,
        leadId: draft.leadId,
        title,
        channel,
        status,
        hasReply,
        isSeen,
        sentAt: (draft.manuallySentAt || draft.updatedAt || draft.createdAt).toISOString(),
        subject: draft.subject,
        body: draft.body,
        recipient,
        recipientName,
        location,
        canonicalUrl,
        sourceMeta,
        replies,
      };
    });

    // Sort strictly so that the latest sent message is guaranteed to be at the very top
    conversations.sort((a, b) => {
      const timeA = new Date(a.sentAt).getTime();
      const timeB = new Date(b.sentAt).getTime();
      return timeB - timeA;
    });

    return NextResponse.json({
      success: true,
      stats: {
        total: totalDrafts,
        sent: totalSent,
        replied: totalReplied,
        whatsapp: totalWhatsApp,
        email: totalEmail,
      },
      conversations,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Failed to fetch conversations" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { draftId, action } = body;

    if (!draftId) {
      return NextResponse.json(
        { success: false, error: "شناسه پیام الزامی است." },
        { status: 400 }
      );
    }

    const draft = await prisma.outreachDraft.findUnique({
      where: { id: draftId },
    });

    if (!draft) {
      return NextResponse.json(
        { success: false, error: "پیام مورد نظر یافت نشد." },
        { status: 404 }
      );
    }

    const currentNotes = draft.responseNotes || "";

    if (action === "toggle_seen" || action === "mark_seen") {
      const isCurrentlySeen = currentNotes.includes("[SEEN]") || draft.status === "REPLIED";
      let updatedNotes = currentNotes;
      if (isCurrentlySeen && action === "toggle_seen") {
        updatedNotes = currentNotes.replace(/\[SEEN\]/g, "").trim();
      } else if (!currentNotes.includes("[SEEN]")) {
        updatedNotes = currentNotes ? `${currentNotes} [SEEN]` : "[SEEN]";
      }

      const updated = await prisma.outreachDraft.update({
        where: { id: draftId },
        data: {
          responseNotes: updatedNotes,
        },
      });

      const isSeenNow = updatedNotes.includes("[SEEN]") || updated.status === "REPLIED";

      return NextResponse.json({
        success: true,
        isSeen: isSeenNow,
        message: isSeenNow
          ? "پیام به عنوان دیده‌شده توسط مشتری علامت‌گذاری شد (دو تیک)."
          : "وضعیت دیده‌شدن برداشته شد (تک تیک).",
      });
    }

    return NextResponse.json(
      { success: false, error: "عملیات درخواست‌شده نامعتبر است." },
      { status: 400 }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "خطا در بروزرسانی وضعیت پیام" },
      { status: 500 }
    );
  }
}
