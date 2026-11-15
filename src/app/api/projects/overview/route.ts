import { NextResponse } from "next/server";
import prisma from "@/lib/db/prisma";
import { calculateTehranReportWindow } from "@/modules/project-discovery/reports/report-window";

export async function GET() {
  try {
    const window = calculateTehranReportWindow(new Date());

    // 1. Source counts
    const totalSources = await prisma.sourceMonitoringConfig.count();
    const activeSources = await prisma.sourceMonitoringConfig.count({
      where: { enabled: true, circuitBreakerOpen: false },
    });
    const failedSources = await prisma.sourceMonitoringConfig.count({
      where: {
        OR: [{ circuitBreakerOpen: true }, { healthStatus: "ERROR" }],
      },
    });

    // 2. Opportunities today in Asia/Tehran window
    const newOpportunitiesToday = await prisma.opportunity.count({
      where: {
        createdAt: {
          gte: window.windowStart,
          lte: window.windowEnd,
        },
      },
    });

    const highPriorityToday = await prisma.opportunity.count({
      where: {
        createdAt: {
          gte: window.windowStart,
          lte: window.windowEnd,
        },
        scoreOverall: { gte: 70 },
      },
    });

    // 3. Pending notifications
    const pendingNotifications = await prisma.opportunityNotification.count({
      where: { status: "PENDING" },
    });

    // 4. Pending raw listings
    const pendingProcessing = await prisma.discoveredListing.count({
      where: { processingStatus: "PENDING" },
    });

    // 5. Last successful monitoring run
    const lastCheckRun = await prisma.sourceCheckRun.findFirst({
      where: { status: "COMPLETED" },
      orderBy: { completedAt: "desc" },
      include: { sourceConfig: true },
    });

    // 6. Recent daily report
    const latestReport = await prisma.dailyReport.findFirst({
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      engineStatus: "ACTIVE",
      totalSources,
      activeSources,
      failedSources,
      newOpportunitiesToday,
      highPriorityToday,
      pendingNotifications,
      pendingProcessing,
      lastMonitoringActivity: lastCheckRun ? {
        sourceName: lastCheckRun.sourceConfig.sourceName,
        completedAt: lastCheckRun.completedAt,
        fetchedCount: lastCheckRun.fetchedCount,
        newCount: lastCheckRun.newCount,
        duplicateCount: lastCheckRun.duplicateCount,
      } : null,
      todayWindow: {
        dateStr: window.reportDateStr,
        start: window.windowStart,
        end: window.windowEnd,
      },
      latestReport: latestReport ? {
        id: latestReport.id,
        date: latestReport.reportDate,
        recordCount: latestReport.recordCount,
        highPriorityCount: latestReport.highPriorityCount,
        generatedAt: latestReport.generatedAt,
      } : null,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

