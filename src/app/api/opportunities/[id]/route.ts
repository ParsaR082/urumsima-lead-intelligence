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
        discoveredListings: {
          orderBy: { firstSeenAt: "desc" },
          take: 5,
        },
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

    const currentOpp = await prisma.opportunity.findUnique({
      where: { id },
      select: { id: true, tags: true, status: true, isDoNotContact: true },
    });

    if (!currentOpp) {
      return NextResponse.json({ error: "فرصت مورد نظر یافت نشد." }, { status: 404 });
    }

    const { status, priority, isDoNotContact, businessLeadUpdate, projectListingUpdate } = body;

    const currentTags = Array.isArray(currentOpp.tags) ? (currentOpp.tags as string[]) : [];
    const isExcluded = currentTags.includes("EXCLUDE_FROM_GERMAN_SALES");

    // Guard 1: Archived foreign records cannot re-enter active German sales workflows
    if (isExcluded && status && status !== "ARCHIVED") {
      return NextResponse.json(
        {
          error:
            "این رکورد به دلیل قرار گرفتن خارج از قلمرو جغرافیایی آلمان قرنطینه و رد شده است و امکان فعال‌سازی مجدد آن در پایپ‌لاین فروش آلمان وجود ندارد.",
        },
        { status: 400 }
      );
    }

    // Guard 2: Do-not-contact / suppressed records cannot be promoted through priority
    if ((currentOpp.isDoNotContact || isDoNotContact === true) && priority && priority !== "LOW") {
      return NextResponse.json(
        {
          error:
            "پرونده‌های موجود در لیست عدم تماس (Do Not Contact) یا اعتراض GDPR Art. 21 نمی‌توانند اولویت بالا دریافت کنند.",
        },
        { status: 400 }
      );
    }

    const data: any = {};
    if (status) data.status = status;
    if (priority) data.priority = priority;
    if (typeof isDoNotContact === "boolean") {
      data.isDoNotContact = isDoNotContact;
      if (isDoNotContact) {
        data.status = "DO_NOT_CONTACT";
        data.priority = "LOW";
        // Suppress all channels in tags under GDPR Art. 21
        const cleanTags = currentTags.filter(
          (t) => !t.startsWith("ELIGIBILITY:")
        );
        cleanTags.push(
          "ELIGIBILITY:EMAIL:NOT_ELIGIBLE",
          "ELIGIBILITY:PHONE:NOT_ELIGIBLE",
          "ELIGIBILITY:POSTAL:NOT_ELIGIBLE",
          "LEGAL_BASIS:GDPR_ART_21_DIRECT_MARKETING_OBJECTION"
        );
        data.tags = cleanTags;
      }
    }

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
