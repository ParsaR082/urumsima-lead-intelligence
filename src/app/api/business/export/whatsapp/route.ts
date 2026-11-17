import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/session";
import { businessCustomExportService, BusinessExportFilters } from "@/modules/discovery/reports/business-custom-export-service";
import prisma from "@/lib/db/prisma";

export async function POST(request: Request) {
  try {
    const user = await requireAuth();
    const body = await request.json().catch(() => ({}));
    const filters: BusinessExportFilters = body.filters || {};
    const recipientPhone = body.recipientPhone || process.env.WHATSAPP_RECIPIENT_PHONE || "989001406844";

    const result = await businessCustomExportService.sendFilteredCsvToWhatsApp(filters, recipientPhone);

    if (!result.success) {
      return NextResponse.json({ error: result.error || "خطا در ارسال فایل به واتساپ" }, { status: 400 });
    }

    await prisma.activity.create({
      data: {
        userId: user.id,
        type: "CAMPAIGN_UPDATED",
        description: `فایل اکسل/CSV خروجی سفارشی (${result.recordCount} کسب‌وکار) توسط ${user.name} به شماره ${recipientPhone} ارسال شد.`,
        metadata: { recordCount: result.recordCount, fileName: result.fileName },
      },
    });

    return NextResponse.json({
      success: true,
      message: `فایل با موفقیت به واتساپ (${recipientPhone}) ارسال شد.`,
      result,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

