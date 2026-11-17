import { NextRequest, NextResponse } from "next/server";
import { chatGptOutreachService } from "@/modules/ai-outreach/chatgpt-outreach.service";
import logger from "@/lib/logger";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (!id) {
    return new NextResponse(
      renderHtml("خطا", "شناسه فرصت (id) مشخص نشده است.", false),
      { headers: { "Content-Type": "text/html; charset=utf-8" }, status: 400 }
    );
  }

  try {
    const result = await chatGptOutreachService.approveAndSendOutreach(id);

    if (!result.success) {
      return new NextResponse(
        renderHtml("خطا در ارسال پیام", result.error || "خطای ناشناخته در ارسال", false, id),
        { headers: { "Content-Type": "text/html; charset=utf-8" }, status: 400 }
      );
    }

    const html = renderHtml(
      "ارسال موفقیت‌آمیز پیام اولیه با هوش مصنوعی",
      `پیام هوشمند چت‌جی‌پی‌تی با موفقیت به شماره کارفرما (+${result.recipientPhone}) ارسال شد.<br><br>
       <strong>متن پیام ارسال شده:</strong><br>
       <div style="background: #0f172a; padding: 12px; border-radius: 8px; margin-top: 8px; font-family: monospace; font-size: 13px; line-height: 1.6; color: #94a3b8; direction: ltr; text-align: left;">
         ${escapeHtml(result.messageSent)}
       </div><br>
       <em>سیستم منتظر پاسخ کارفرما می‌ماند. به محض ارسال اولین پاسخ، سیستم شما را باخبر می‌کند.</em>`,
      true,
      id
    );

    return new NextResponse(html, {
      headers: { "Content-Type": "text/html; charset=utf-8" },
      status: 200,
    });
  } catch (err: any) {
    logger.error(`[ApiAiOutreachApprove] Error: ${err.message}`);
    return new NextResponse(
      renderHtml("خطای سیستمی", err.message || "خطای غیرمنتظره", false, id),
      { headers: { "Content-Type": "text/html; charset=utf-8" }, status: 500 }
    );
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;")
    .replace(/\n/g, "<br>");
}

function renderHtml(title: string, messageHtml: string, isSuccess: boolean, oppId?: string): string {
  return `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title} | سامانه هوشمند اروم‌سیما</title>
  <style>
    body {
      margin: 0;
      padding: 24px;
      background: #020617;
      color: #f8fafc;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      box-sizing: border-box;
    }
    .card {
      background: #0b132b;
      border: 1px solid ${isSuccess ? "#10b98144" : "#ef444444"};
      border-radius: 20px;
      padding: 32px;
      max-width: 560px;
      width: 100%;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
    }
    .badge {
      display: inline-flex;
      align-items: center;
      padding: 6px 14px;
      border-radius: 9999px;
      font-size: 13px;
      font-weight: 600;
      background: ${isSuccess ? "#10b98122" : "#ef444422"};
      color: ${isSuccess ? "#34d399" : "#f87171"};
      margin-bottom: 20px;
    }
    h1 {
      font-size: 20px;
      font-weight: 700;
      margin: 0 0 16px 0;
      color: #ffffff;
    }
    p {
      font-size: 14px;
      line-height: 1.7;
      color: #cbd5e1;
      margin: 0 0 24px 0;
    }
    .btn {
      display: inline-block;
      background: #2563eb;
      color: #ffffff;
      padding: 12px 24px;
      border-radius: 12px;
      text-decoration: none;
      font-size: 14px;
      font-weight: 600;
      transition: background 0.2s;
    }
    .btn:hover {
      background: #1d4ed8;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">${isSuccess ? "✔ تایید و ارسال شد" : "✖ خطا در ارسال"}</div>
    <h1>${title}</h1>
    <p>${messageHtml}</p>
    ${
      oppId
        ? `<a href="/opportunities/${oppId}" class="btn">مشاهده پرونده کامل در سامانه</a>`
        : `<a href="/opportunities" class="btn">بازگشت به فهرست فرصت‌ها</a>`
    }
  </div>
</body>
</html>`;
}

