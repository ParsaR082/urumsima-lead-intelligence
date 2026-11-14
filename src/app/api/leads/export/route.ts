import { NextResponse } from "next/server";
import prisma from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/session";

function escapeCsvCell(val: any): string {
  if (val === null || val === undefined) return '""';
  const str = String(val).replace(/"/g, '""');
  return `"${str}"`;
}

export async function GET(request: Request) {
  try {
    await requireAuth();
    const { searchParams } = new URL(request.url);
    const campaignId = searchParams.get("campaignId");

    const where: any = {};
    if (campaignId) {
      where.campaigns = { some: { campaignId } };
    }

    const leads = await prisma.lead.findMany({
      where,
      orderBy: { opportunityScore: "desc" },
      include: {
        industry: true,
        sources: { include: { provider: true }, take: 1 },
      },
    });

    const headers = [
      "ID",
      "Business Name",
      "Country",
      "City",
      "Address",
      "Website URL",
      "Phone",
      "Email",
      "Instagram URL",
      "Facebook URL",
      "WhatsApp Phone",
      "Opportunity Score",
      "Website Quality Score",
      "Lead Status",
      "Score Reasons",
      "Source Provider",
      "Do Not Contact",
      "Created At",
    ];

    const rows = leads.map((lead) => [
      escapeCsvCell(lead.id),
      escapeCsvCell(lead.name),
      escapeCsvCell(lead.countryName),
      escapeCsvCell(lead.city),
      escapeCsvCell(lead.address),
      escapeCsvCell(lead.websiteUrl),
      escapeCsvCell(lead.phone),
      escapeCsvCell(lead.email),
      escapeCsvCell(lead.instagramUrl),
      escapeCsvCell(lead.facebookUrl),
      escapeCsvCell(lead.whatsappPhone),
      escapeCsvCell(lead.opportunityScore),
      escapeCsvCell(lead.websiteQualityScore),
      escapeCsvCell(lead.leadStatus),
      escapeCsvCell(lead.scoreExplanation),
      escapeCsvCell(lead.sources[0]?.provider?.displayName || "Manual"),
      escapeCsvCell(lead.isDoNotContact ? "Yes" : "No"),
      escapeCsvCell(lead.createdAt.toISOString()),
    ]);

    // UTF-8 BOM for Persian and European character support in Microsoft Excel
    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n");

    return new Response(csvContent, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="urumsima_leads_export_${Date.now()}.csv"`,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

