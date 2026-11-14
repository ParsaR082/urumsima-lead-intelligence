import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/session";
import {
  analyzeLeadWithGemini,
  analyzeOpportunityWithGemini,
  isGeminiConfigured,
} from "@/modules/ai-scoring/gemini-service";
import prisma from "@/lib/db/prisma";

export async function POST(request: Request) {
  try {
    await requireAuth();
    const body = await request.json();
    const { leadId, opportunityId, forceReanalyze, language } = body;
    const targetId = opportunityId || leadId;

    if (!targetId) {
      return NextResponse.json(
        { error: "شناسه فرصت (opportunityId) یا شناسه سرنخ (leadId) الزامی است." },
        { status: 400 }
      );
    }

    if (!isGeminiConfigured()) {
      return NextResponse.json(
        {
          error: "GEMINI_NOT_CONFIGURED",
          message:
            "کلید API هوش مصنوعی Gemini در متغیرهای محیطی سرور (.env) تنظیم نشده است. می‌توانید کلید خود را در Google AI Studio دریافت و در فایل .env قرار دهید.",
        },
        { status: 400 }
      );
    }

    // Check if target is an Opportunity in database
    const opp = await prisma.opportunity.findUnique({
      where: { id: targetId },
    });

    let result;
    if (opp) {
      result = await analyzeOpportunityWithGemini(targetId, {
        forceReanalyze: !!forceReanalyze,
        language: language || "fa",
      });
    } else {
      result = await analyzeLeadWithGemini(targetId, {
        forceReanalyze: !!forceReanalyze,
        language: language || "fa",
      });
    }

    return NextResponse.json({ success: true, ...result });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
