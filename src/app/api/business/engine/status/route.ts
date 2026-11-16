import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/session";
import { globalBusinessMonitoringEngine } from "@/modules/discovery/monitoring/business-monitoring-engine";
import prisma from "@/lib/db/prisma";

export async function GET() {
  try {
    await requireAuth();

    const status = globalBusinessMonitoringEngine.getStatus();
    const history = await globalBusinessMonitoringEngine.getRecentHistory();

    const [totalLeadsInDb, totalOpportunitiesInDb] = await Promise.all([
      prisma.opportunity.count({ where: { type: "BUSINESS_LEAD" } }),
      prisma.opportunity.count(),
    ]);

    const recentLeads = await prisma.opportunity.findMany({
      where: {
        type: "BUSINESS_LEAD",
      },
      take: 12,
      orderBy: { createdAt: "desc" },
      include: {
        businessLead: true,
      },
    });

    return NextResponse.json({
      success: true,
      status: {
        ...status,
        totalLeadsInDb,
        totalOpportunitiesInDb,
      },
      history,
      recentLeads,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 401 });
  }
}

