import { NextResponse } from "next/server";
import prisma from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/session";
import {
  validateTelephoneReview,
  validatePostalReview,
  TelephoneApprovalReview,
  PostalComplianceReview,
} from "@/modules/compliance/german-outreach-rules";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const body = await request.json();

    const opportunity = await prisma.opportunity.findUnique({
      where: { id },
      include: { businessLead: true },
    });

    if (!opportunity) {
      return NextResponse.json({ error: "فرصت یافت نشد." }, { status: 404 });
    }

    if (opportunity.isDoNotContact || opportunity.status === "DO_NOT_CONTACT") {
      return NextResponse.json(
        {
          error:
            "GDPR Art. 21: این پرونده در لیست عدم تماس قرار دارد و ثبت تاییدیه برای آن مجاز نیست.",
        },
        { status: 400 }
      );
    }

    const tagsArray = Array.isArray(opportunity.tags)
      ? (opportunity.tags as string[])
      : [];

    if (
      opportunity.status === "ARCHIVED" ||
      tagsArray.includes("EXCLUDE_FROM_GERMAN_SALES")
    ) {
      return NextResponse.json(
        {
          error:
            "این رکورد به دلیل قرار گرفتن خارج از مرزهای آلمان قرنطینه و رد شده است و امکان تایید کانال‌های تماس برای آن وجود ندارد.",
        },
        { status: 400 }
      );
    }

    const { channel } = body;
    const timestamp = new Date().toISOString();

    if (channel === "telephone") {
      const telephoneReview: TelephoneApprovalReview = {
        concreteReason: body.concreteReason || "",
        presumedConsentEvidence: body.presumedConsentEvidence || "",
        intendedSubject: body.intendedSubject || "",
        reviewerIdentity: body.reviewerIdentity || user.email || user.name,
        reviewTimestamp: timestamp,
        decision: body.decision === "APPROVED" ? "APPROVED" : "REJECTED",
        decisionRationale: body.decisionRationale || "",
      };

      const validation = validateTelephoneReview(telephoneReview);
      if (!validation.isValid) {
        return NextResponse.json({ error: validation.error }, { status: 400 });
      }

      // Update tags
      const newPhoneState =
        telephoneReview.decision === "APPROVED" ? "ELIGIBLE" : "NOT_ELIGIBLE";
      const cleanTags = tagsArray.filter(
        (t) =>
          !t.startsWith("ELIGIBILITY:PHONE:") &&
          !t.startsWith("REVIEW:PHONE:")
      );
      cleanTags.push(
        `ELIGIBILITY:PHONE:${newPhoneState}`,
        `REVIEW:PHONE:${telephoneReview.decision}`,
        `REVIEWER:PHONE:${telephoneReview.reviewerIdentity}`
      );

      const updated = await prisma.opportunity.update({
        where: { id },
        data: { tags: cleanTags },
      });

      // Record detailed compliance activity
      await prisma.activity.create({
        data: {
          opportunityId: id,
          userId: user.id,
          type: "COMPLIANCE_TELEPHONE_REVIEW",
          description: `ارزیابی انطباق تماس تلفنی (UWG §7(2)(1)) توسط ${telephoneReview.reviewerIdentity}: ${telephoneReview.decision}`,
          metadata: {
            channel: "telephone",
            decision: telephoneReview.decision,
            concreteReason: telephoneReview.concreteReason,
            presumedConsentEvidence: telephoneReview.presumedConsentEvidence,
            intendedSubject: telephoneReview.intendedSubject,
            reviewerIdentity: telephoneReview.reviewerIdentity,
            decisionRationale: telephoneReview.decisionRationale,
            timestamp,
          },
        },
      });

      return NextResponse.json({
        success: true,
        channel: "telephone",
        state: newPhoneState,
        review: telephoneReview,
        opportunity: updated,
      });
    }

    if (channel === "postal") {
      const postalReview: PostalComplianceReview = {
        recipientType: body.recipientType || "CORPORATE_ENTITY",
        lawfulBasis: body.lawfulBasis || "GDPR_ART_6_1_F_BALANCING_TEST",
        addressSource: body.addressSource || "",
        objectionsChecked: Boolean(body.objectionsChecked),
        hasActiveObjection: Boolean(body.hasActiveObjection),
        reviewerIdentity: body.reviewerIdentity || user.email || user.name,
        reviewTimestamp: timestamp,
        decision: body.decision === "APPROVED" ? "APPROVED" : "REJECTED",
        decisionRationale: body.decisionRationale || "",
      };

      const validation = validatePostalReview(postalReview);
      if (!validation.isValid) {
        return NextResponse.json({ error: validation.error }, { status: 400 });
      }

      // Update tags
      const newPostalState =
        postalReview.decision === "APPROVED" ? "ELIGIBLE" : "NOT_ELIGIBLE";
      const cleanTags = tagsArray.filter(
        (t) =>
          !t.startsWith("ELIGIBILITY:POSTAL:") &&
          !t.startsWith("REVIEW:POSTAL:") &&
          !t.startsWith("RECIPIENT_TYPE:")
      );
      cleanTags.push(
        `ELIGIBILITY:POSTAL:${newPostalState}`,
        `REVIEW:POSTAL:${postalReview.decision}`,
        `RECIPIENT_TYPE:${postalReview.recipientType}`,
        `REVIEWER:POSTAL:${postalReview.reviewerIdentity}`
      );

      const updated = await prisma.opportunity.update({
        where: { id },
        data: { tags: cleanTags },
      });

      // Record detailed compliance activity
      await prisma.activity.create({
        data: {
          opportunityId: id,
          userId: user.id,
          type: "COMPLIANCE_POSTAL_REVIEW",
          description: `ارزیابی انطباق مکاتبه پستی (GDPR Art. 6(1)(f) / UWG §7(1)) توسط ${postalReview.reviewerIdentity}: ${postalReview.decision}`,
          metadata: {
            channel: "postal",
            decision: postalReview.decision,
            recipientType: postalReview.recipientType,
            lawfulBasis: postalReview.lawfulBasis,
            addressSource: postalReview.addressSource,
            objectionsChecked: postalReview.objectionsChecked,
            hasActiveObjection: postalReview.hasActiveObjection,
            reviewerIdentity: postalReview.reviewerIdentity,
            decisionRationale: postalReview.decisionRationale,
            timestamp,
          },
        },
      });

      return NextResponse.json({
        success: true,
        channel: "postal",
        state: newPostalState,
        review: postalReview,
        opportunity: updated,
      });
    }

    return NextResponse.json(
      { error: "کانال مورد نظر (channel) باید 'telephone' یا 'postal' باشد." },
      { status: 400 }
    );
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

