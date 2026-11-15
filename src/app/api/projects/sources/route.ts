import { NextResponse } from "next/server";
import prisma from "@/lib/db/prisma";
import { projectSourceRegistry } from "@/modules/project-discovery/adapters/registry";

export async function GET() {
  try {
    // Ensure DB configs are synced
    await projectSourceRegistry.syncDatabaseConfigs();

    const sources = await prisma.sourceMonitoringConfig.findMany({
      include: {
        _count: {
          select: {
            checkRuns: true,
            discoveredListings: true,
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({ sources });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

