import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/session";
import { analyzeLeadWithGemini, isGeminiConfigured } from "@/modules/ai-scoring/gemini-service";

export async function POST(request: Request) {
  try {
    await requireAuth();
    const body = await request.json();
    const { leadId, forceReanalyze, language } = body;

    if (!leadId) {
      return NextResponse.json({ error: "leadId الزامی است." }, { status: 400 });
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

    const result = await analyzeLeadWithGemini(leadId, {
      forceReanalyze: !!forceReanalyze,
      language: language || "fa",
    });

    return NextResponse.json({ success: true, ...result });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

