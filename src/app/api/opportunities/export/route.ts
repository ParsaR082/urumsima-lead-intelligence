import { NextResponse } from "next/server";
import prisma from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/session";

/**
 * Escapes a cell value for CSV output and prevents formula injection attacks.
 * If a value starts with =, +, -, @, \t, or \r, prefix with a single quote.
 */
export function sanitizeCsvCell(value: any): string {
  if (value === null || value === undefined) return "";
  let str = String(value);

  // Formula injection defense: prevent Excel/Calc execution
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }

  // If contains delimiter, quote, or newline, escape and quote
  if (/[",\n\r]/.test(str)) {
    str = `"${str.replace(/"/g, '""')}"`;
  }

  return str;
}

export async function GET(request: Request) {
  try {
    await requireAuth();
    const { searchParams } = new URL(request.url);

    const type = searchParams.get("type"); // "ALL" | "BUSINESS" | "PROJECT" | "BUSINESS_LEAD" | "PROJECT_LISTING"
    const status = searchParams.get("status");
    const priority = searchParams.get("priority");
    const country = searchParams.get("country");
    const campaignId = searchParams.get("campaignId");
    const scoreMin = searchParams.get("scoreMin") ? parseInt(searchParams.get("scoreMin")!, 10) : undefined;
    const ids = searchParams.get("ids")?.split(",").filter(Boolean);

    const where: any = {};
    if (type === "BUSINESS" || type === "BUSINESS_LEAD") {
      where.type = "BUSINESS_LEAD";
    } else if (type === "PROJECT" || type === "PROJECT_LISTING") {
      where.type = "PROJECT_LISTING";
    } else if (type && type !== "ALL") {
      where.type = type;
    }

    if (status) where.status = status;
    if (priority) where.priority = priority;
    if (country && country !== "ALL") where.countryCode = country.toUpperCase();
    if (campaignId) where.campaigns = { some: { campaignId } };
    if (ids && ids.length > 0) where.id = { in: ids };

    if (scoreMin !== undefined) {
      where.scoreOverall = { gte: scoreMin };
    }

    const opportunities = await prisma.opportunity.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        businessLead: true,
        projectListing: true,
        sources: {
          include: { sourceRegistry: true },
        },
        audits: {
          where: { status: "COMPLETED" },
          orderBy: { completedAt: "desc" },
          take: 1,
        },
      },
      take: 5000, // Export safety cap
    });

    const headers = [
      "شناسه (ID)",
      "نوع فرصت (Type)",
      "عنوان / نام کسب‌وکار (Title)",
      "کشور (Country)",
      "کد کشور (Country Code)",
      "شهر (City)",
      "آدرس (Address)",
      "وضعیت (Status)",
      "اولویت (Priority)",
      "امتیاز ارزیابی کلی (Overall Score)",
      "وب‌سایت رسمی (Website URL)",
      "وضعیت وب‌سایت (Website Status)",
      "شماره تماس (Phone)",
      "ایمیل (Email)",
      "شماره واتساپ (WhatsApp)",
      "اینستاگرام (Instagram)",
      "فیسبوک (Facebook)",
      "لینکدین (LinkedIn)",
      "نام کارفرما (Client Name)",
      "موقعیت کارفرما (Client Location)",
      "نوع بودجه (Budget Type)",
      "حداقل بودجه (Budget Min)",
      "حداکثر بودجه (Budget Max)",
      "ارز (Currency)",
      "مهارت‌های مورد نیاز (Required Skills)",
      "امتیاز فنی ممیزی (Technical Score)",
      "امتیاز سئو (SEO Score)",
      "خلاصه هوش مصنوعی (AI Summary)",
      "توضیح امتیاز (Score Explanation)",
      "منبع اصلی (Primary Source)",
      "تاریخ کشف (Created At)",
    ];

    const rows: string[] = [];
    rows.push(headers.map(sanitizeCsvCell).join(","));

    for (const opp of opportunities) {
      const bLead = opp.businessLead;
      const prj = opp.projectListing;
      const latestAudit = opp.audits[0];
      const primarySource = opp.sources[0]?.sourceRegistry?.displayName || opp.sources[0]?.sourceRegistryId || "";

      const row = [
        opp.id,
        opp.type === "BUSINESS_LEAD" ? "کسب‌وکار" : "پروژه / مناقصه",
        opp.title,
        opp.countryName || "",
        opp.countryCode || "",
        opp.city || "",
        opp.address || "",
        opp.status,
        opp.priority,
        opp.scoreOverall !== null ? opp.scoreOverall : "",
        bLead?.officialWebsiteUrl || "",
        bLead?.websiteStatus || "",
        bLead?.phone || "",
        bLead?.email || "",
        bLead?.whatsappPhone || "",
        bLead?.instagramUrl || "",
        bLead?.facebookUrl || "",
        bLead?.linkedinUrl || "",
        prj?.clientDisplayName || "",
        prj?.clientLocation || "",
        prj?.budgetType || "",
        prj?.budgetMin !== null ? prj?.budgetMin : "",
        prj?.budgetMax !== null ? prj?.budgetMax : "",
        prj?.currency || "",
        Array.isArray(prj?.requiredSkills) ? (prj?.requiredSkills as string[]).join("; ") : "",
        latestAudit?.technicalScore !== null ? latestAudit?.technicalScore : "",
        latestAudit?.seoScore !== null ? latestAudit?.seoScore : "",
        opp.summary || "",
        opp.scoreExplanation || "",
        primarySource,
        opp.createdAt.toISOString(),
      ];

      rows.push(row.map(sanitizeCsvCell).join(","));
    }

    // Prepend UTF-8 BOM (\uFEFF) so Excel correctly displays Persian & UTF-8 characters
    const csvContent = "\uFEFF" + rows.join("\r\n");
    const filename = `urumsima_opportunities_${new Date().toISOString().slice(0, 10)}.csv`;

    return new Response(csvContent, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
