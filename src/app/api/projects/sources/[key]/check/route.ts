import { NextRequest, NextResponse } from "next/server";
import { globalOpportunityMonitoringEngine } from "@/modules/project-discovery/monitoring/monitoring-engine";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ key: string }> }
) {
  try {
    const { key } = await params;
    const summary = await globalOpportunityMonitoringEngine.executeSourceCheck(key);
    return NextResponse.json({ success: true, summary });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

