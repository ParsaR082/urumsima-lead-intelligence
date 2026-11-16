import { whatsappClient } from "../src/modules/project-discovery/notifications/whatsapp-client";

async function main() {
  console.log("================================================================================");
  console.log("  🚀 اتصال مستقیم و محلی به واتساپ (WhatsApp Web QR Connection)");
  console.log("================================================================================");
  console.log("دستورالعمل:");
  console.log("۱. واتساپ را در گوشی موبایل خود باز کنید.");
  console.log("۲. به بخش تنظیمات (Settings) > دستگاه‌های متصل (Linked Devices) بروید.");
  console.log("۳. گزینه 'Link a Device' (اتصال یک دستگاه) را انتخاب کنید.");
  console.log("۴. دوربین گوشی را مقابل بارکد (QR Code) زیر بگیرید.");
  console.log("================================================================================\n");

  await whatsappClient.init();

  // Poll state until connected
  const checkInterval = setInterval(async () => {
    const state = whatsappClient.getState();

    if (state.isConnected) {
      clearInterval(checkInterval);
      console.log("\n================================================================================");
      console.log(`  🎉 تبریک! واتساپ با موفقیت متصل شد.`);
      console.log(`  📱 شماره دستگاه متصل: +${state.userPhone}`);
      console.log("================================================================================\n");

      const recipient = process.env.WHATSAPP_RECIPIENT_PHONE || state.userPhone;
      if (recipient) {
        console.log(`در حال ارسال پیام تست آزمایشی به شماره: +${recipient} ...`);
        const testRes = await whatsappClient.sendTextMessage(
          recipient,
          `🟢 *تست اتصال موفقیت‌آمیز سیستم پایش هوشمند اروم‌سیما*

واتساپ شما با موفقیت به سامانه پایش و کشف ۲۴ ساعته پروژه‌ها متصل شد.
از این لحظه، به محض کشف هر آگهی واجد شرایط وب یا موبایل در سراسر جهان، اعلان آن را در همین چت دریافت خواهید کرد.

⏱ تاریخ تست: ${new Date().toLocaleString("fa-IR")}`
        );

        if (testRes.success) {
          console.log("\x1b[32m✔ پیام تست آزمایشی با موفقیت در واتساپ دریافت شد!\x1b[0m\n");
        } else {
          console.warn(`⚠ خطا در ارسال پیام تست: ${testRes.error}`);
        }
      }

      console.log("سشن ذخیره شد. برای خروج Ctrl+C را فشار دهید.");
    }
  }, 2000);
}

main().catch((err) => {
  console.error("Fatal error:", err);
});

