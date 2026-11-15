import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db/prisma";

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10));
    const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get("limit") || "25", 10)));
    const search = url.searchParams.get("search")?.trim() || "";
    const country = url.searchParams.get("country")?.trim() || "";
    const source = url.searchParams.get("source")?.trim() || "";
    const status = url.searchParams.get("status")?.trim() || "";
    const minScore = url.searchParams.get("minScore") ? parseInt(url.searchParams.get("minScore")!, 10) : undefined;

    const where: any = {
      type: { in: ["PROJECT_LISTING", "PROCUREMENT_NOTICE", "EMPLOYMENT_SIGNAL"] },
    };

    if (search) {
      where.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { titleFa: { contains: search, mode: "insensitive" } },
        { summary: { contains: search, mode: "insensitive" } },
        { summaryFa: { contains: search, mode: "insensitive" } },
      ];
    }

    if (country && country !== "ALL") {
      where.countryCode = country;
    }

    if (status && status !== "ALL") {
      where.status = status;
    }

    if (source && source !== "ALL") {
      where.projectListing = {
        sourcePlatform: source,
      };
    }

    if (minScore !== undefined) {
      where.scoreOverall = { gte: minScore };
    }

    const total = await prisma.opportunity.count({ where });
    const opportunities = await prisma.opportunity.findMany({
      where,
      include: {
        projectListing: true,
        sources: true,
        listingReferences: true,
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    });

    return NextResponse.json({
      data: opportunities,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
