import { NextResponse } from "next/server";
import prisma from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/session";

export async function GET() {
  try {
    await requireAuth();

    const sources = await prisma.sourceRegistry.findMany({
      orderBy: [{ domain: "asc" }, { id: "asc" }],
    });

    // Mask environment key presence without leaking secret values
    const safeSources = sources.map((s) => {
      const envKeys = (s.envKeyNames as string[]) || [];
      const hasConfiguredKeys = envKeys.length === 0 || envKeys.every((k) => !!process.env[k]);

      return {
        id: s.id,
        displayName: s.displayName,
        domain: s.domain,
        accessMode: s.accessMode,
        costCategory: s.costCategory,
        authType: s.authType,
        envKeyNames: s.envKeyNames,
        hasConfiguredKeys,
        homepageUrl: s.homepageUrl,
        docsUrl: s.docsUrl,
        countryCoverage: s.countryCoverage,
        knownLimitations: s.knownLimitations,
        rateLimitRps: s.rateLimitRps,
        concurrencyLimit: s.concurrencyLimit,
        attributionRequired: s.attributionRequired,
        attributionText: s.attributionText,
        attributionUrl: s.attributionUrl,
        licenseTermsUrl: s.licenseTermsUrl,
        enabled: s.enabled,
        isScheduledEnabled: s.isScheduledEnabled,
        exportEligible: s.exportEligible,
        lastHealthStatus: s.lastHealthStatus,
        lastTestedAt: s.lastTestedAt,
        lastErrorMessage: s.lastErrorMessage,
      };
    });

    return NextResponse.json({ success: true, sources: safeSources });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: err.status || 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAuth();
    const body = await request.json();
    const { id, enabled, isScheduledEnabled, exportEligible } = body;

    if (!id) {
      return NextResponse.json({ error: "شناسه منبع الزامی است." }, { status: 400 });
    }

    const updated = await prisma.sourceRegistry.update({
      where: { id },
      data: {
        ...(typeof enabled === "boolean" ? { enabled } : {}),
        ...(typeof isScheduledEnabled === "boolean" ? { isScheduledEnabled } : {}),
        ...(typeof exportEligible === "boolean" ? { exportEligible } : {}),
      },
    });

    return NextResponse.json({ success: true, source: updated });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

