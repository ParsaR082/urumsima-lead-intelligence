import { NextResponse } from "next/server";
import prisma from "@/lib/db/prisma";
import { calculateTehranReportWindow } from "@/modules/project-discovery/reports/report-window";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const window = calculateTehranReportWindow(new Date());
    const projectTypeFilter: any = { in: ["PROJECT_LISTING", "PROCUREMENT_NOTICE"] };

    // 1. Source monitoring health counts
    const totalSources = await prisma.sourceMonitoringConfig.count();
    const activeSources = await prisma.sourceMonitoringConfig.count({
      where: { enabled: true, circuitBreakerOpen: false },
    });
    const failedSources = await prisma.sourceMonitoringConfig.count({
      where: {
        OR: [{ circuitBreakerOpen: true }, { healthStatus: "ERROR" }],
      },
    });

    // 2. Motor B Project opportunities (Today vs Total)
    const newOpportunitiesToday = await prisma.opportunity.count({
      where: {
        createdAt: {
          gte: window.windowStart,
          lte: window.windowEnd,
        },
        type: projectTypeFilter,
      },
    });

    const totalProjectOpportunities = await prisma.opportunity.count({
      where: {
        type: projectTypeFilter,
      },
    });

    // 3. High Priority / Qualified Projects (Score 70+)
    const highPriorityToday = await prisma.opportunity.count({
      where: {
        createdAt: {
          gte: window.windowStart,
          lte: window.windowEnd,
        },
        type: projectTypeFilter,
        scoreOverall: { gte: 70 },
      },
    });

    const highPriorityTotal = await prisma.opportunity.count({
      where: {
        type: projectTypeFilter,
        scoreOverall: { gte: 70 },
      },
    });

    // 4. Direct contact opportunities (Direct phone/email/WhatsApp without intermediary)
    const directContactToday = await prisma.opportunity.count({
      where: {
        createdAt: {
          gte: window.windowStart,
          lte: window.windowEnd,
        },
        type: projectTypeFilter,
        hasDirectContact: true,
      },
    });

    const directContactTotal = await prisma.opportunity.count({
      where: {
        type: projectTypeFilter,
        hasDirectContact: true,
      },
    });

    // 5. Notifications stats (WhatsApp/Telegram)
    const sentNotificationsToday = await prisma.opportunityNotification.count({
      where: {
        status: "SENT",
        createdAt: {
          gte: window.windowStart,
          lte: window.windowEnd,
        },
      },
    });

    const totalSentNotifications = await prisma.opportunityNotification.count({
      where: { status: "SENT" },
    });

    const pendingNotifications = await prisma.opportunityNotification.count({
      where: { status: "PENDING" },
    });

    const failedNotifications = await prisma.opportunityNotification.count({
      where: { status: "FAILED" },
    });

    // 6. Pending raw listings waiting for ingestion/enrichment
    const pendingProcessing = await prisma.discoveredListing.count({
      where: { processingStatus: "PENDING" },
    });

    // 7. Last successful monitoring run
    const lastCheckRun = await prisma.sourceCheckRun.findFirst({
      where: { status: "COMPLETED" },
      orderBy: { completedAt: "desc" },
      include: { sourceConfig: true },
    });

    // 8. Recent daily report
    const latestReport = await prisma.dailyReport.findFirst({
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      engineStatus: "ACTIVE",
      serverTimestamp: new Date().toISOString(),
      totalSources,
      activeSources,
      failedSources,
      newOpportunitiesToday,
      totalProjectOpportunities,
      highPriorityToday,
      highPriorityTotal,
      directContactToday,
      directContactTotal,
      sentNotificationsToday,
      totalSentNotifications,
      pendingNotifications,
      failedNotifications,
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
