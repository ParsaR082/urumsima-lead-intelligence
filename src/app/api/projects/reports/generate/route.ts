import { NextRequest, NextResponse } from "next/server";
import { dailyReportService } from "@/modules/project-discovery/reports/daily-report-service";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const forceRegenerate = Boolean(body.forceRegenerate);
    const targetDate = body.targetDate ? new Date(body.targetDate) : undefined;

    const result = await dailyReportService.generateDailyReport({
      targetDate,
      forceRegenerate,
    });

    return NextResponse.json({ success: true, result });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

