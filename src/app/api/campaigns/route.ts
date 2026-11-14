import { NextResponse } from "next/server";
import prisma from "@/lib/db/prisma";
import { addJobToQueue, QUEUE_NAMES } from "@/lib/queue/bullmq";
import { requireAuth } from "@/lib/auth/session";

export async function GET() {
  try {
    await requireAuth();
    const campaigns = await prisma.campaign.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        industry: true,
        _count: { select: { leads: true } },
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
      countryCode,
      countryName,
      city,
      industryKey,
      keywords,
      languages,
      providerKeys,
      maxResults,
    } = body;

    if (!name || !countryCode || !city || !providerKeys || providerKeys.length === 0) {
      return NextResponse.json(
        { error: "نام کمپین، کشور، شهر و حداقل یک ارائه‌دهنده داده الزامی است." },
        { status: 400 }
      );
    }

    // Find industry
    let industryId: string | undefined;
    if (industryKey) {
      const ind = await prisma.industry.findUnique({ where: { key: industryKey } });
      if (ind) industryId = ind.id;
    }

    // 1. Create Campaign in database
    const campaign = await prisma.campaign.create({
      data: {
        name: name.trim(),
        countryCode: countryCode.toUpperCase(),
        countryName: countryName || countryCode,
        city: city.trim(),
        industryId,
        keywords: keywords || [],
        languages: languages || ["en", "fa"],
        providerKeys: providerKeys,
        maxResults: maxResults || 50,
        status: "QUEUED",
        progress: {
          discovered: 0,
          duplicates: 0,
          processed: 0,
          total: maxResults || 50,
        },
      },
    });

    // 2. Enqueue discovery jobs for each selected provider
    for (const providerKey of providerKeys) {
      await addJobToQueue(QUEUE_NAMES.DISCOVERY, {
        jobType: "discover-businesses",
        payload: {
          campaignId: campaign.id,
          providerKey,
          input: {
            countryCode: campaign.countryCode,
            countryName: campaign.countryName,
            city: campaign.city,
            industryKey: industryKey || "other_custom",
            keywords: keywords || [],
            languages: languages || ["en", "fa"],
            maxResults: campaign.maxResults,
          },
        },
      });
    }

    // Record activity
    await prisma.activity.create({
      data: {
        campaignId: campaign.id,
        userId: user.id,
        type: "CAMPAIGN_CREATED",
        description: `کمپین کشف "${campaign.name}" برای شهر ${campaign.city} ایجاد و وارد صف اجرا شد.`,
        metadata: {
          providers: providerKeys,
          maxResults: campaign.maxResults,
        },
      },
    });

    return NextResponse.json({ success: true, campaign });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

