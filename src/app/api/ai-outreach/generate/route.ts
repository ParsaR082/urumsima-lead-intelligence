import { NextRequest, NextResponse } from "next/server";
import { chatGptOutreachService } from "@/modules/ai-outreach/chatgpt-outreach.service";
import logger from "@/lib/logger";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { opportunityId, forceLanguage, customInstructions } = body;

    if (!opportunityId) {
      return NextResponse.json({ error: "شناسه فرصت (opportunityId) الزامی است." }, { status: 400 });
    }

    const result = await chatGptOutreachService.generateOutreach(opportunityId, {
      forceLanguage,
      customInstructions,
    });

    return NextResponse.json({
      success: true,
      draft: result,
    });
  } catch (err: any) {
    logger.error(`[ApiAiOutreachGenerate] Error: ${err.message}`);
    return NextResponse.json({ error: err.message || "خطا در تولید پیام هوشمند" }, { status: 500 });
  }
}

