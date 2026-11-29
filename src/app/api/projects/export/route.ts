import { NextRequest, NextResponse } from "next/server";
import { generateMotorBExports } from "@/scripts/export-motor-b";
import fs from "fs";
import path from "path";
import logger from "@/lib/logger";
import { whatsappClient } from "@/modules/project-discovery/notifications/whatsapp-client";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type") || "all"; // "all" | "direct"
    const sendWhatsApp = searchParams.get("whatsapp") === "true";

    // Ensure latest exports are generated
    const res = await generateMotorBExports();

    const targetFile = type === "direct" ? res.directFilePath : res.allFilePath;
    const fileName = type === "direct" ? "motor_b_direct_contact_listings.csv" : "motor_b_all_listings.csv";
    const recordCount = type === "direct" ? res.directCount : res.allCount;

    if (!fs.existsSync(targetFile)) {
      return NextResponse.json({ error: "فایل خروجی یافت نشد." }, { status: 404 });
    }

    if (sendWhatsApp) {
      const recipientPhone = process.env.WHATSAPP_RECIPIENT_PHONE || "989339455473";
      const caption = `📊 *خروجی آگهی‌های موتور ب (پروژه‌ها و آگهی‌های کارفرما)*
━━━━━━━━━━━━━━━━━━━━
📌 نوع خروجی: *${type === "direct" ? "فقط دارای ارتباط مستقیم" : "تمامی آگهی‌ها"}*
📈 تعداد رکوردهای ثبت‌شده: *${recordCount} پروژه*

📎 فایل اکسل/CSV شما پیوست شد.
━━━━━━━━━━━━━━━━━━━━`;

      const waRes = await whatsappClient.sendDocument(recipientPhone, targetFile, fileName, caption);
      return NextResponse.json({
        success: waRes.success,
        recordCount,
        fileName,
        whatsappSent: waRes.success,
        error: waRes.error,
      });
    }

    const fileBuffer = fs.readFileSync(targetFile);

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${fileName}"`,
      },
    });
  } catch (err: any) {
    logger.error(`[ApiProjectsExport] Error: ${err.message}`);
    return NextResponse.json({ error: err.message || "خطا در استخراج خروجی موتور ب" }, { status: 500 });
  }
}

