import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/session";
import { businessCustomExportService, BusinessExportFilters } from "@/modules/discovery/reports/business-custom-export-service";

export async function POST(request: Request) {
  try {
    await requireAuth();
    const body: BusinessExportFilters = await request.json().catch(() => ({}));

    const preview = await businessCustomExportService.getPreview(body);

    return NextResponse.json({
      success: true,
      preview,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

