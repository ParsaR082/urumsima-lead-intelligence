import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/session";
import { runWebsiteAudit } from "@/modules/website-analysis/audit-service";
import prisma from "@/lib/db/prisma";

export async function POST(request: Request) {
  try {
    await requireAuth();
    const body = await request.json();
    const { leadId, opportunityId, url, allowLocalhost } = body;
    const targetId = opportunityId || leadId;

    if (!targetId || !url) {
      return NextResponse.json(
        { error: "شناسه مورد نظر (opportunityId یا leadId) و آدرس وب‌سایت الزامی است." },
        { status: 400 }
      );
    }

    const auditResult = await runWebsiteAudit(targetId, url, !!allowLocalhost);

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
    const opportunityId = searchParams.get("opportunityId");

    const where: any = {};
    if (opportunityId) where.opportunityId = opportunityId;
    if (leadId) where.leadId = leadId;

    const audits = await prisma.websiteAudit.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 30,
      include: {
        lead: {
          select: { id: true, name: true, websiteUrl: true, city: true },
        },
        opportunity: {
          select: { id: true, title: true, type: true, city: true, countryName: true },
        },
      },
    });

    return NextResponse.json({ success: true, audits });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
