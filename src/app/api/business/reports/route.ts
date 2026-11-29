import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/session";
import { businessDailyReportService } from "@/modules/discovery/reports/business-daily-report-service";
import prisma from "@/lib/db/prisma";

export async function GET() {
  try {
    await requireAuth();

    const reports = await prisma.dailyReport.findMany({
      where: {
        reportDate: { endsWith: "-biz" },
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    });

    return NextResponse.json({
      success: true,
      reports,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 401 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireAuth();
    const body = await request.json().catch(() => ({}));

    const result = await businessDailyReportService.generateDailyReport({
      forceRegenerate: body.forceRegenerate ?? true,
      recipientPhone: body.recipientPhone || process.env.WHATSAPP_RECIPIENT_PHONE || "989339455473",
    });

    await prisma.activity.create({
      data: {
        userId: user.id,
        type: "CAMPAIGN_UPDATED",
        description: `گزارش اکسل/CSV روزانه کسب‌وکارها (موتور ۱) به صورت دستی توسط ${user.name} تولید و به واتساپ ارسال شد.`,
        metadata: { recordCount: result.recordCount, notificationSent: result.notificationSent },
      },
    });

    return NextResponse.json({
      success: true,
      message: "گزارش روزانه کسب‌وکارها با موفقیت تولید و به واتساپ ارسال شد.",
      result,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

