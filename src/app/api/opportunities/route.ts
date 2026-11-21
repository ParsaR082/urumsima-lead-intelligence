import { NextResponse } from "next/server";
import prisma from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/session";

export async function GET(request: Request) {
  try {
    await requireAuth();
    const { searchParams } = new URL(request.url);

    const type = searchParams.get("type"); // "ALL" | "BUSINESS" | "PROJECT" | "BUSINESS_LEAD" | "PROJECT_LISTING"
    const status = searchParams.get("status");
    const priority = searchParams.get("priority");
    const search = searchParams.get("search")?.trim();
    const country = searchParams.get("country");
    const city = searchParams.get("city");
    const scoreMin = searchParams.get("scoreMin") ? parseInt(searchParams.get("scoreMin")!, 10) : undefined;
    const scoreMax = searchParams.get("scoreMax") ? parseInt(searchParams.get("scoreMax")!, 10) : undefined;
    const campaignId = searchParams.get("campaignId");
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "25", 10)));
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") === "asc" ? "asc" : "desc";

    const where: any = {};

    // 1. Type Filter
    if (type === "BUSINESS" || type === "BUSINESS_LEAD") {
      where.type = "BUSINESS_LEAD";
    } else if (type === "PROJECT" || type === "PROJECT_LISTING") {
      where.type = "PROJECT_LISTING";
    } else if (type && type !== "ALL") {
      where.type = type;
    }

    // 2. Status Filter (Default: exclude ARCHIVED unless explicitly requested)
    const includeArchived = searchParams.get("includeArchived") === "true";
    if (status && status !== "ALL") {
      where.status = status;
    } else if (!status && !includeArchived) {
      where.status = { not: "ARCHIVED" };
    }

    // 3. Priority Filter
    if (priority) {
      where.priority = priority;
    }

    // 4. Country Filter
    if (country && country !== "ALL") {
      where.countryCode = country.toUpperCase();
    }

    // 5. City Filter
    if (city && city !== "ALL") {
      where.city = { contains: city, mode: "insensitive" };
    }

    // 6. Campaign Filter
    if (campaignId) {
      where.campaigns = {
        some: { campaignId },
      };
    }

    // 7. Score Filter
    if (scoreMin !== undefined || scoreMax !== undefined) {
      const scoreRange: any = {};
      if (scoreMin !== undefined) scoreRange.gte = scoreMin;
      if (scoreMax !== undefined) scoreRange.lte = scoreMax;
      where.scoreOverall = scoreRange;
    }

    // 8. Search Keyword Filter
    if (search) {
      const searchConditions = [
        { title: { contains: search, mode: "insensitive" } },
        { city: { contains: search, mode: "insensitive" } },
        { countryName: { contains: search, mode: "insensitive" } },
        {
          businessLead: {
            OR: [
              { officialWebsiteUrl: { contains: search, mode: "insensitive" } },
              { normalizedDomain: { contains: search, mode: "insensitive" } },
              { phone: { contains: search, mode: "insensitive" } },
              { email: { contains: search, mode: "insensitive" } },
              { industryKey: { contains: search, mode: "insensitive" } },
            ],
          },
        },
        {
          projectListing: {
            OR: [
              { clientDisplayName: { contains: search, mode: "insensitive" } },
              { fullDescription: { contains: search, mode: "insensitive" } },
            ],
          },
        },
      ];

      if (where.OR) {
        where.AND = [{ OR: where.OR }, { OR: searchConditions }];
        delete where.OR;
      } else {
        where.OR = searchConditions;
      }
    }

    // Sorting
    let orderBy: any = {};
    if (sortBy === "score") {
      orderBy = [{ scoreOverall: sortOrder }, { createdAt: "desc" }];
    } else if (sortBy === "title") {
      orderBy = [{ title: sortOrder }, { createdAt: "desc" }];
    } else if (sortBy === "priority") {
      orderBy = [{ priority: sortOrder }, { createdAt: "desc" }];
    } else if (sortBy === "lastSeenAt") {
      orderBy = [{ lastSeenAt: sortOrder }, { createdAt: "desc" }];
    } else {
      orderBy = [{ createdAt: sortOrder }, { id: "desc" }];
    }

    const [total, opportunities] = await Promise.all([
      prisma.opportunity.count({ where }),
      prisma.opportunity.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy,
        include: {
          businessLead: true,
          projectListing: true,
          sources: {
            include: {
              sourceRegistry: {
                select: { id: true, displayName: true, domain: true, accessMode: true },
              },
            },
          },
          audits: {
            where: { status: "COMPLETED" },
            orderBy: { completedAt: "desc" },
            take: 1,
          },
          _count: {
            select: { contacts: true, audits: true, outreachDrafts: true },
          },
        },
      }),
    ]);

    // Aggregate counts for summary badges
    const [businessCount, projectCount, highPriorityCount] = await Promise.all([
      prisma.opportunity.count({ where: { type: "BUSINESS_LEAD" } }),
      prisma.opportunity.count({ where: { type: "PROJECT_LISTING" } }),
      prisma.opportunity.count({ where: { priority: "HIGH" } }),
    ]);

    return NextResponse.json({
      success: true,
      opportunities,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      stats: {
        totalOpportunities: businessCount + projectCount,
        businessCount,
        projectCount,
        highPriorityCount,
      },
    });
  } catch (err: any) {
    if (err?.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
