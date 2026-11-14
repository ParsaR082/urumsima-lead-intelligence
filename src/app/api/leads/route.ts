import { NextResponse } from "next/server";
import prisma from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/session";
import {
  normalizeDomain,
  normalizeUrl,
  normalizePhone,
  normalizeBusinessName,
  normalizeCountryCode,
} from "@/modules/discovery/normalization";
import { calculateOpportunityScore } from "@/modules/ai-scoring/scoring";

export async function GET(request: Request) {
  try {
    await requireAuth();
    const { searchParams } = new URL(request.url);

    const q = searchParams.get("q") || "";
    const country = searchParams.get("country");
    const status = searchParams.get("status");
    const hasWebsite = searchParams.get("hasWebsite");
    const campaignId = searchParams.get("campaignId");
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const order = searchParams.get("order") === "asc" ? "asc" : "desc";
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "20", 10);
    const skip = (page - 1) * limit;

    const where: any = {};

    if (q) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { normalizedDomain: { contains: q, mode: "insensitive" } },
        { city: { contains: q, mode: "insensitive" } },
      ];
    }

    if (country) {
      where.countryCode = country.toUpperCase();
    }

    if (status) {
      where.leadStatus = status;
    }

    if (hasWebsite === "true") {
      where.websiteUrl = { not: null };
    } else if (hasWebsite === "false") {
      where.websiteUrl = null;
    }

    if (campaignId) {
      where.campaigns = {
        some: { campaignId },
      };
    }

    const [total, leads] = await Promise.all([
      prisma.lead.count({ where }),
      prisma.lead.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: order },
        include: {
          industry: true,
          audits: {
            where: { status: "COMPLETED" },
            take: 1,
            orderBy: { completedAt: "desc" },
          },
          sources: {
            include: { provider: true },
            take: 1,
          },
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      leads,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireAuth();
    const body = await request.json();

    const { name, countryCode, countryName, city, address, websiteUrl, phone, email, category } = body;

    if (!name || !countryCode || !city) {
      return NextResponse.json(
        { error: "نام کسب‌وکار، کشور و شهر الزامی است." },
        { status: 400 }
      );
    }

    const normDomain = normalizeDomain(websiteUrl);
    const normUrl = normalizeUrl(websiteUrl);
    const normPhone = normalizePhone(phone, countryCode);
    const normName = normalizeBusinessName(name);

    // Compute deterministic initial score
    const scores = calculateOpportunityScore({
      hasWebsite: !!normUrl,
      hasPhone: !!normPhone,
      hasEmail: !!email,
      hasAddress: !!address,
    });

    const lead = await prisma.lead.create({
      data: {
        name: name.trim(),
        normalizedName: normName,
        countryCode: normalizeCountryCode(countryCode),
        countryName: countryName || countryCode,
        city: city.trim(),
        address: address?.trim(),
        websiteUrl: normUrl,
        normalizedDomain: normDomain,
        phone: normPhone,
        email: email?.trim().toLowerCase(),
        websiteStatus: normUrl ? "NOT_RESEARCHED" : "NO_WEBSITE_FOUND",
        leadStatus: "NEW",
        opportunityScore: scores.opportunityScore,
        businessPotentialScore: scores.businessPotentialScore,
        websiteQualityScore: scores.websiteQualityScore,
        serviceFitScore: scores.serviceFitScore,
        scoreExplanation: scores.explanation,
      },
    });

    // Add manual LeadSource
    let manualProvider = await prisma.discoveryProvider.findUnique({
      where: { key: "manual" },
    });
    if (!manualProvider) {
      manualProvider = await prisma.discoveryProvider.create({
        data: {
          key: "manual",
          displayName: "ورود دستی کاربر (Manual Entry)",
          enabled: true,
        },
      });
    }

    await prisma.leadSource.create({
      data: {
        leadId: lead.id,
        providerId: manualProvider.id,
        externalId: `manual_${lead.id}`,
        verificationStatus: "USER_VERIFIED",
      },
    });

    await prisma.activity.create({
      data: {
        leadId: lead.id,
        userId: user.id,
        type: "LEAD_MANUALLY_CREATED",
        description: `سرنخ جدید "${lead.name}" به صورت دستی ثبت شد.`,
      },
    });

    return NextResponse.json({ success: true, lead });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

