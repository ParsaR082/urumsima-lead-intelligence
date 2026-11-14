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

    const opportunity = await prisma.opportunity.findUnique({
      where: { id },
      include: {
        businessLead: true,
        projectListing: true,
        sources: {
          include: {
            sourceRegistry: true,
          },
        },
        fieldProvenances: {
          where: { isCurrent: true },
        },
        audits: {
          orderBy: { createdAt: "desc" },
          take: 5,
        },
        contacts: {
          orderBy: { createdAt: "desc" },
        },
        analyses: {
          orderBy: { createdAt: "desc" },
          take: 3,
        },
        outreachDrafts: {
          orderBy: { createdAt: "desc" },
        },
        activities: {
          orderBy: { createdAt: "desc" },
          take: 20,
        },
      },
    });

    if (!opportunity) {
      return NextResponse.json({ error: "فرصت مورد نظر یافت نشد." }, { status: 404 });
    }

    return NextResponse.json({ success: true, opportunity });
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

    const { status, priority, isDoNotContact, businessLeadUpdate, projectListingUpdate } = body;

    const data: any = {};
    if (status) data.status = status;
    if (priority) data.priority = priority;
    if (typeof isDoNotContact === "boolean") data.isDoNotContact = isDoNotContact;

    const updated = await prisma.opportunity.update({
      where: { id },
      data,
    });

    if (businessLeadUpdate) {
      await prisma.businessLeadDetails.updateMany({
        where: { opportunityId: id },
        data: businessLeadUpdate,
      });
    }

    if (projectListingUpdate) {
      await prisma.projectListingDetails.updateMany({
        where: { opportunityId: id },
        data: projectListingUpdate,
      });
    }

    // Record activity
    await prisma.activity.create({
      data: {
        opportunityId: id,
        userId: user.id,
        type: "OPPORTUNITY_UPDATED",
        description: `وضعیت فرصت توسط ${user.name} بروزرسانی شد.`,
        metadata: { status, priority, isDoNotContact },
      },
    });

    return NextResponse.json({ success: true, opportunity: updated });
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

    await prisma.opportunity.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, message: "فرصت با موفقیت حذف شد." });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
