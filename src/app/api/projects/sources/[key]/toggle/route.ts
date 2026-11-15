import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/prisma";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ key: string }> }
) {
  try {
    const { key } = await params;
    const body = await req.json();
    const enabled = Boolean(body.enabled);

    const updated = await prisma.sourceMonitoringConfig.update({
      where: { sourceKey: key },
      data: { enabled },
    });

    return NextResponse.json({ success: true, source: updated });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

