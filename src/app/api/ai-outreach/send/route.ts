import { NextRequest, NextResponse } from "next/server";
import { chatGptOutreachService } from "@/modules/ai-outreach/chatgpt-outreach.service";
import logger from "@/lib/logger";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { opportunityId, customMessage, draftId } = body;

    if (!opportunityId) {
      return NextResponse.json({ error: "شناسه فرصت (opportunityId) الزامی است." }, { status: 400 });
    }

    const result = await chatGptOutreachService.approveAndSendOutreach(opportunityId, {
      customMessage,
      draftId,
    });

    if (!result.success) {
      return NextResponse.json({ error: result.error || "خطا در ارسال پیام" }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (err: any) {
    logger.error(`[ApiAiOutreachSend] Error: ${err.message}`);
    return NextResponse.json({ error: err.message || "خطا در ارسال پیام" }, { status: 500 });
  }
}

