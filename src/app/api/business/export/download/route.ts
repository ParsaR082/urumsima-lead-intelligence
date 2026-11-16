import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/session";
import { businessCustomExportService, BusinessExportFilters } from "@/modules/discovery/reports/business-custom-export-service";

export async function POST(request: Request) {
  try {
    await requireAuth();
    const filters: BusinessExportFilters = await request.json().catch(() => ({}));

    const { csvContent, fileName } = await businessCustomExportService.generateFilteredCsv(filters);

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${fileName}"`,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    await requireAuth();
    const { searchParams } = new URL(request.url);

    const filters: BusinessExportFilters = {
      countryCode: searchParams.get("countryCode") || undefined,
      city: searchParams.get("city") || undefined,
      industryKey: searchParams.get("industryKey") || undefined,
      websiteFilter: (searchParams.get("websiteFilter") as any) || undefined,
      contactFilter: (searchParams.get("contactFilter") as any) || undefined,
      dateRange: (searchParams.get("dateRange") as any) || undefined,
      startDate: searchParams.get("startDate") || undefined,
      endDate: searchParams.get("endDate") || undefined,
      minScore: searchParams.get("minScore") ? parseInt(searchParams.get("minScore")!, 10) : undefined,
      priority: (searchParams.get("priority") as any) || undefined,
      searchTerm: searchParams.get("searchTerm") || undefined,
    };

    const { csvContent, fileName } = await businessCustomExportService.generateFilteredCsv(filters);

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${fileName}"`,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

