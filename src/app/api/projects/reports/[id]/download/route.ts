import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import prisma from "@/lib/db/prisma";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const report = await prisma.dailyReport.findUnique({
      where: { id },
    });

    if (!report || !report.filePath) {
      return NextResponse.json({ error: "Report not found" }, { status: 404 });
    }

    if (!fs.existsSync(report.filePath)) {
      return NextResponse.json({ error: "Report file missing on server storage" }, { status: 404 });
    }

    const fileContent = fs.readFileSync(report.filePath);
    const fileName = path.basename(report.filePath);

    return new NextResponse(fileContent, {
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

