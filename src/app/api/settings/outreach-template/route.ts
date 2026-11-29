import { NextResponse } from "next/server";
import {
  getOutreachSettings,
  saveOutreachSettings,
  resetOutreachSettings,
} from "@/config/outreach-settings";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const settings = getOutreachSettings();
    return NextResponse.json({ success: true, settings });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    if (body.action === "reset") {
      const reset = resetOutreachSettings();
      return NextResponse.json({
        success: true,
        message: "تنظیمات متن ریشه با موفقیت به مقادیر پیش‌فرض اروم‌سیما بازگردانی شد.",
        settings: reset,
      });
    }

    const {
      rootTemplateFa,
      rootTemplateEn,
      whatsappNumber,
      telegramUrl,
      telegramHandle,
      email,
    } = body;

    const updated = saveOutreachSettings({
      ...(rootTemplateFa ? { rootTemplateFa: rootTemplateFa.trim() } : {}),
      ...(rootTemplateEn ? { rootTemplateEn: rootTemplateEn.trim() } : {}),
      ...(whatsappNumber ? { whatsappNumber: whatsappNumber.trim() } : {}),
      ...(telegramUrl ? { telegramUrl: telegramUrl.trim() } : {}),
      ...(telegramHandle ? { telegramHandle: telegramHandle.trim() } : {}),
      ...(email ? { email: email.trim() } : {}),
    });

    return NextResponse.json({
      success: true,
      message: "تنظیمات متن ریشه پیام‌ها با موفقیت ذخیره شد.",
      settings: updated,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}
