import { NextResponse } from "next/server";
import prisma from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/session";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth();
    const { id } = await params;

    const lead = await prisma.lead.findUnique({
      where: { id },
      include: {
        industry: true,
        sources: {
          include: { provider: true },
        },
        websites: {
          include: {
            audits: {
              orderBy: { createdAt: "desc" },
            },
          },
        },
        audits: {
          orderBy: { createdAt: "desc" },
        },
        analyses: {
          orderBy: { createdAt: "desc" },
        },
        contacts: true,
        outreachDrafts: {
          orderBy: { createdAt: "desc" },
        },
        activities: {
          orderBy: { createdAt: "desc" },
          take: 20,
        },
      },
    });

    if (!lead) {
      return NextResponse.json({ error: "سرنخ یافت نشد." }, { status: 404 });
    }

    return NextResponse.json({ success: true, lead });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const body = await request.json();

    const { leadStatus, isDoNotContact, websiteUrl, phone, email, notes } = body;

    const updates: any = {};
    if (leadStatus !== undefined) updates.leadStatus = leadStatus;
    if (isDoNotContact !== undefined) updates.isDoNotContact = isDoNotContact;
    if (websiteUrl !== undefined) updates.websiteUrl = websiteUrl;
    if (phone !== undefined) updates.phone = phone;
    if (email !== undefined) updates.email = email;

    const updatedLead = await prisma.lead.update({
      where: { id },
      data: updates,
    });

    if (leadStatus) {
      await prisma.activity.create({
        data: {
          leadId: id,
          userId: user.id,
          type: "STATUS_CHANGED",
          description: `وضعیت سرنخ به "${leadStatus}" تغییر یافت.`,
        },
      });
    }

    if (isDoNotContact !== undefined) {
      await prisma.activity.create({
        data: {
          leadId: id,
          userId: user.id,
          type: "SUPPRESSION_UPDATED",
          description: isDoNotContact
            ? "کسب‌وکار به لیست عدم تماس (Do Not Contact) اضافه شد."
            : "کسب‌وکار از لیست عدم تماس خارج شد.",
        },
      });
    }

    return NextResponse.json({ success: true, lead: updatedLead });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;

    await prisma.lead.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

