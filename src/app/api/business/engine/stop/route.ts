import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/session";
import { globalBusinessMonitoringEngine } from "@/modules/discovery/monitoring/business-monitoring-engine";
import prisma from "@/lib/db/prisma";

export async function POST() {
  try {
    const user = await requireAuth();

    const status = await globalBusinessMonitoringEngine.stop();

    await prisma.activity.create({
      data: {
        userId: user.id,
        type: "CAMPAIGN_UPDATED",
        description: `موتور کاوش نامحدود کسب‌وکارها توسط ${user.name} متوقف شد.`,
        metadata: { isRunning: status.isRunning, lastTickAt: status.lastTickAt },
      },
    });

    return NextResponse.json({
      success: true,
      message: "موتور کاوش پیوسته کسب‌وکارها متوقف شد.",
      status,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

