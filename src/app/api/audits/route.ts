import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/session";
import { runWebsiteAudit } from "@/modules/website-analysis/audit-service";
import prisma from "@/lib/db/prisma";

export async function POST(request: Request) {
  try {
    await requireAuth();
    const body = await request.json();
    const { leadId, url, allowLocalhost } = body;

    if (!leadId || !url) {
      return NextResponse.json({ error: "leadId و آدرس وب‌سایت الزامی است." }, { status: 400 });
    }

    const auditResult = await runWebsiteAudit(leadId, url, !!allowLocalhost);

    return NextResponse.json({ success: true, audit: auditResult });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    await requireAuth();
    const { searchParams } = new URL(request.url);
    const leadId = searchParams.get("leadId");

    const where: any = {};
    if (leadId) where.leadId = leadId;

    const audits = await prisma.websiteAudit.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 20,
      include: {
        lead: {
          select: { id: true, name: true, websiteUrl: true, city: true },
        },
      },
    });

    return NextResponse.json({ success: true, audits });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

