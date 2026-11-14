import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/session";
import { createOutreachDraft, updateDraftStatus } from "@/modules/outreach/outreach-service";
import prisma from "@/lib/db/prisma";

export async function GET(request: Request) {
  try {
    await requireAuth();
    const { searchParams } = new URL(request.url);
    const leadId = searchParams.get("leadId");

    const where: any = {};
    if (leadId) where.leadId = leadId;

    const drafts = await prisma.outreachDraft.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        lead: {
          select: { id: true, name: true, city: true, websiteUrl: true, isDoNotContact: true },
        },
      },
    });

    return NextResponse.json({ success: true, drafts });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await requireAuth();
    const body = await request.json();
    const { leadId, channel, language, tone } = body;

    if (!leadId) {
      return NextResponse.json({ error: "leadId الزامی است." }, { status: 400 });
    }

    const draft = await createOutreachDraft({
      leadId,
      channel: channel || "EMAIL",
      language: language || "fa",
      tone: tone || "consultative",
    });

    return NextResponse.json({ success: true, draft });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAuth();
    const body = await request.json();
    const { draftId, status, notes } = body;

    if (!draftId || !status) {
      return NextResponse.json({ error: "draftId و status الزامی است." }, { status: 400 });
    }

    const updated = await updateDraftStatus(draftId, status, notes);

    return NextResponse.json({ success: true, draft: updated });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

