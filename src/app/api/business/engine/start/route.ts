import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/session";
import { globalBusinessMonitoringEngine } from "@/modules/discovery/monitoring/business-monitoring-engine";
import prisma from "@/lib/db/prisma";

export async function POST(request: Request) {
  try {
    const user = await requireAuth();
    const body = await request.json().catch(() => ({}));

    const {
      countryScope = "AUTO",
      industryKey = "all_industries",
      keywords = [],
      resetCooldowns = false,
    } = body;

    // Create an ongoing campaign in DB for tracking
    const campaignName =
      countryScope === "AUTO"
        ? "کاوش نامحدود بازارهای برتر جهان (Global Auto-Pilot)"
        : `کاوش نامحدود سراسر کشور ${countryScope}`;

    const campaign = await prisma.campaign.create({
      data: {
        name: campaignName,
        discoveryMode: "BUSINESS",
        geographyMode: countryScope === "AUTO" ? "WORLDWIDE" : "CUSTOM",
        countryCode: countryScope === "AUTO" ? "GLOBAL" : countryScope,
        countryName: countryScope === "AUTO" ? "Worldwide" : countryScope,
        city: "All",
        keywords: Array.isArray(keywords) ? keywords : [],
        languages: ["fa", "en", "de"],
        providerKeys: ["BIZ-F01"],
        maxResults: 999999, // Unlimited
        status: "RUNNING",
        progress: {
          discovered: 0,
          duplicates: 0,
          processed: 0,
          total: 999999,
        },
      },
    });

    const status = await globalBusinessMonitoringEngine.start({
      countryScope,
      industryKey,
      keywords,
      campaignId: campaign.id,
      resetCooldowns,
    });

    // Record activity
    await prisma.activity.create({
      data: {
        campaignId: campaign.id,
        userId: user.id,
        type: "CAMPAIGN_CREATED",
        description: `موتور کاوش نامحدود کسب‌وکارها (موتور ۱) توسط ${user.name} فعال شد (قلمرو: ${countryScope}، رسته: ${industryKey}).`,
        metadata: { countryScope, industryKey, keywords },
      },
    });

    return NextResponse.json({
      success: true,
      message: "موتور کاوش نامحدود و پیوسته کسب‌وکارها با موفقیت فعال شد.",
      status,
      campaignId: campaign.id,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

