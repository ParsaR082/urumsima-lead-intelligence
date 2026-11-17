import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/session";
import { globalBusinessMonitoringEngine } from "@/modules/discovery/monitoring/business-monitoring-engine";

export async function POST(request: Request) {
  try {
    await requireAuth();
    const body = await request.json().catch(() => ({}));
    const { countryCode } = body;

    let clearedCount = 0;
    if (countryCode && countryCode !== "ALL" && countryCode !== "AUTO") {
      clearedCount = await globalBusinessMonitoringEngine.clearCountryCooldowns(countryCode);
    } else {
      clearedCount = await globalBusinessMonitoringEngine.clearAllCooldowns();
    }

    const status = await globalBusinessMonitoringEngine.getStatus();

    return NextResponse.json({
      success: true,
      clearedCount,
      message: `قفل زمانی شهرهای مورد نظر (${clearedCount} مورد) با موفقیت پاکسازی شد.`,
      status,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "خطا در پاکسازی قفل زمانی شهرها" },
      { status: 500 }
    );
  }
}

