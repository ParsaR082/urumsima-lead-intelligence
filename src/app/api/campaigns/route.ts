import { NextResponse } from "next/server";
import prisma from "@/lib/db/prisma";
import { addJobToQueue, QUEUE_NAMES } from "@/lib/queue/bullmq";
import { requireAuth } from "@/lib/auth/session";

export async function GET(request: Request) {
  try {
    await requireAuth();
    const { searchParams } = new URL(request.url);
    const discoveryMode = searchParams.get("discoveryMode");

    const where: any = {};
    if (discoveryMode && (discoveryMode === "BUSINESS" || discoveryMode === "PROJECT")) {
      where.discoveryMode = discoveryMode;
    }

    const campaigns = await prisma.campaign.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        industry: true,
        providerRuns: {
          include: {
            sourceRegistry: {
              select: { id: true, displayName: true, domain: true, accessMode: true },
            },
          },
        },
        _count: {
          select: { leads: true, opportunities: true },
        },
      },
    });

    return NextResponse.json({ success: true, campaigns });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 401 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireAuth();
    const body = await request.json();

    const {
      name,
      discoveryMode = "BUSINESS",
      geographyMode = "WORLDWIDE",
      countryCode,
      countryName,
      city,
      targetCountries = [],
      targetRegions = [],
      targetCities = [],
      serviceCategories = [],
      industryKey,
      keywords = [],
      languages = ["fa", "en", "de"],
      providerKeys,
      maxResults = 50,
      budgetMin,
      budgetMax,
      currency = "EUR",
      spendCapEur,
      filters = {},
    } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ error: "نام کمپین الزامی است." }, { status: 400 });
    }

    if (!providerKeys || !Array.isArray(providerKeys) || providerKeys.length === 0) {
      return NextResponse.json(
        { error: "حداقل انتخاب یک منبع یا ارائه‌دهنده داده برای شروع کمپین الزامی است." },
        { status: 400 }
      );
    }

    // Geographic defaults
    const isWorldwide = geographyMode === "WORLDWIDE";
    const resolvedCountryCode = isWorldwide ? "GLOBAL" : (countryCode || targetCountries[0] || "GLOBAL").toUpperCase();
    const resolvedCountryName = isWorldwide ? "Worldwide" : (countryName || targetCountries[0] || "Worldwide");
    const resolvedCity = isWorldwide ? "All" : (city || targetCities[0] || "All");

    // Industry resolution
    let industryId: string | undefined;
    if (industryKey) {
      const ind = await prisma.industry.findUnique({ where: { key: industryKey } });
      if (ind) industryId = ind.id;
    }

    // 1. Create Campaign in database
    const campaign = await prisma.campaign.create({
      data: {
        name: name.trim(),
        discoveryMode: discoveryMode === "PROJECT" ? "PROJECT" : "BUSINESS",
        geographyMode: isWorldwide ? "WORLDWIDE" : "CUSTOM",
        countryCode: resolvedCountryCode,
        countryName: resolvedCountryName,
        city: resolvedCity,
        targetCountries: Array.isArray(targetCountries) ? targetCountries : [],
        targetRegions: Array.isArray(targetRegions) ? targetRegions : [],
        targetCities: Array.isArray(targetCities) ? targetCities : [],
        serviceCategories: Array.isArray(serviceCategories) ? serviceCategories : [],
        industryId,
        keywords: Array.isArray(keywords) ? keywords : [],
        languages: Array.isArray(languages) ? languages : ["fa", "en", "de"],
        providerKeys: providerKeys,
        maxResults: Number(maxResults) || 50,
        budgetMin: budgetMin != null ? Number(budgetMin) : null,
        budgetMax: budgetMax != null ? Number(budgetMax) : null,
        currency: currency || "EUR",
        spendCapEur: spendCapEur != null ? Number(spendCapEur) : null,
        filters: filters || {},
        status: "QUEUED",
        progress: {
          discovered: 0,
          duplicates: 0,
          processed: 0,
          total: Number(maxResults) || 50,
        },
      },
    });

    // 2. Create ProviderSubRuns & Enqueue discovery jobs
    const subRuns = [];
    for (const providerKey of providerKeys) {
      // Create sub-run record if provider is in source registry
      let subRunId: string | undefined;
      const sourceExists = await prisma.sourceRegistry.findUnique({
        where: { id: providerKey },
      });

      if (sourceExists) {
        const subRun = await prisma.providerSubRun.create({
          data: {
            campaignId: campaign.id,
            sourceRegistryId: providerKey,
            status: "WAITING",
          },
        });
        subRunId = subRun.id;
        subRuns.push(subRun);
      }

      // Enqueue job for background execution
      await addJobToQueue(QUEUE_NAMES.DISCOVERY, {
        jobType: discoveryMode === "PROJECT" ? "discover-projects" : "discover-businesses",
        payload: {
          campaignId: campaign.id,
          providerSubRunId: subRunId,
          providerKey,
          discoveryMode: campaign.discoveryMode,
          input: {
            campaignId: campaign.id,
            countryCode: campaign.countryCode,
            countryName: campaign.countryName,
            city: campaign.city,
            targetCountries: campaign.targetCountries,
            targetCities: campaign.targetCities,
            industryKey: industryKey || "all_industries",
            keywords: campaign.keywords,
            languages: campaign.languages,
            serviceCategories: campaign.serviceCategories,
            budgetMin: campaign.budgetMin,
            budgetMax: campaign.budgetMax,
            currency: campaign.currency,
            maxResults: campaign.maxResults,
          },
        },
      });
    }

    // 3. Record audit activity
    await prisma.activity.create({
      data: {
        campaignId: campaign.id,
        userId: user.id,
        type: "CAMPAIGN_CREATED",
        description: `کمپین ${discoveryMode === "PROJECT" ? "پروژه و مناقصات" : "کسب‌وکارها"} با نام "${campaign.name}" (${isWorldwide ? "جهانی" : resolvedCity}) ایجاد و به صف وظایف ارسال شد.`,
        metadata: {
          discoveryMode: campaign.discoveryMode,
          geographyMode: campaign.geographyMode,
          providers: providerKeys,
          maxResults: campaign.maxResults,
        },
      },
    });

    return NextResponse.json({ success: true, campaign, subRuns });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
