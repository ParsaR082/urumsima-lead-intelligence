# UrumSima Lead Intelligence (سامانه هوشمند کشف سرنخ اروم‌سیما)

> پلتفرم محلی (Local-First) کشف کسب‌وکارها، ممیزی فنی وب‌سایت‌ها، اولویت‌بندی هوشمند فرصت‌ها و آماده‌سازی پیشنهادهای اختصاصی برای شرکت طراحی و توسعه وب **اروم‌سیما (UrumSima)**.

---

## ۱. نمای کلی و معماری سیستم

این سیستم به صورت کاملاً بومی و مستقل از سرویس‌های ابری بر روی رایانه شما اجرا می‌شود:

- **فرانت‌اند و APIها:** Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS (با پشتیبانی کامل از چینش راست‌به‌چپ RTL برای زبان فارسی).
- **پایگاه داده:** PostgreSQL 18 همراه با Prisma ORM برای نگهداری سرنخ‌ها، اصالت منبع داده‌ها (Provenance)، گزارش‌های ممیزی و پیش‌نویس‌ها.
- **صف پردازش پس‌زمینه:** Redis 8 + BullMQ جهت تفکیک وظایف سنگین ممیزی و استخراج بدون کند شدن رابط کاربری.
- **موتور ممیزی وب‌سایت:** Playwright Chromium (Headless) با محافظت پیشرفته در برابر حملات SSRF.
- **تحلیل هوش مصنوعی:** Google Gemini API با استفاده از SDK رسمی `@google/genai` و مدل پیش‌فرض `gemini-3.8-flash`.

```mermaid
flowchart LR
    A["کاربر / رابط کاربری"] --> B["Next.js 15 App Router"]
    B --> C["PostgreSQL 18 (Prisma)"]
    B --> D["Redis 8 (BullMQ)"]
    D --> E["فرآیند پس‌زمینه Worker"]
    E --> F["Playwright Chromium"]
    E --> G["Google Gemini AI"]
    E --> H["OpenStreetMap / Fixture"]
    E --> C
```

---

## ۲. پیش‌نیازها در محیط ویندوز (Windows)

- **Node.js:** نسخه v22 یا بالاتر (LTS)
- **PostgreSQL 18:** در حال اجرا روی پورت `5432` (یا کانتینر داکر)
- **Redis 8:** در حال اجرا روی پورت `6379` (نصب‌شده از طریق winget یا داکر)

---

## ۳. مراحل راه‌اندازی و اجرا (PowerShell / Batch)

### روش یکپارچه با نمایش لاگ‌های زنده (توصیه‌شده):

برای اجرای تمام سرویس‌ها (پایگاه داده PostgreSQL 18، ردیس Redis 8، ورکر پس‌زمینه BullMQ و وب‌اپلیکیشن Next.js 15) به صورت همزمان در یک کنسول با نمایش لاگ‌های زنده و تفکیک رنگی:

- **از طریق فایل Batch (دابل کلیک یا خط فرمان CMD):**
  ```cmd
  run.bat
  ```
- **از طریق PowerShell:**
  ```powershell
  .\run.ps1
  ```
- **از طریق npm:**
  ```bash
  npm run dev:all
  ```

#### تفکیک رنگی لاگ‌ها در یک پنجره:

- `[DB]` (زرد): گزارش‌ها و لاگ پایگاه داده PostgreSQL 18
- `[REDIS]` (بنفش): وضعیت و اتصالات Redis
- `[WORKER]` (فیروزه‌ای): عملیات پس‌زمینه کشف لید، ممیزی و هوش مصنوعی BullMQ
- `[WEB]` (آبی): درخواست‌ها و رندرهای وب‌اپلیکیشن Next.js

_(برای خاموش کردن و متوقف‌سازی کامل کلیه سرویس‌ها می‌توانید `Ctrl+C` بزنید یا فایل `stop.bat` یا `.\scripts\stop-all.ps1` را اجرا نمایید)._

---

### حالت پروداکشن (Production Mode):

```cmd
run-prod.bat
# یا
npm run start:all
```

---

### روش مرحله‌به‌مرحله (دستی):

فایل `.env.example` را به `.env` کپی کنید:

```powershell
Copy-Item .env.example .env
```

مقادیر محلی را بررسی کنید:

```env
DATABASE_URL=postgresql://postgres@localhost:5432/urumsima_leads
REDIS_URL=redis://localhost:6379
AUTH_SECRET=your-secure-secret-key-32-characters
INITIAL_ADMIN_EMAIL=admin@urumsima.local
INITIAL_ADMIN_PASSWORD=AdminUrumSima2026!
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.8-flash
```

### گام ۲: همگام‌سازی پایگاه داده و بارگذاری داده‌های اولیه

```powershell
npx prisma db push
npm run db:seed
```

### گام ۳: اجرای ورکر پس‌زمینه (Background Worker)

در یک تب ترمینال:

```powershell
npm run worker
```

### گام ۴: اجرای وب‌اپلیکیشن (Next.js)

در تب دیگر ترمینال:

```powershell
npm run dev
# یا اجرای بیلد پروداکشن:
npm run build
npm start
```

سپس مرورگر خود را باز کرده و به آدرس **[http://localhost:3000](http://localhost:3000)** بروید.

---

## ۴. اجرای تست‌ها و اعتبارسنجی

### اجرای تست‌های واحد و یکپارچگی (Vitest)

```powershell
npm test
```

_۲۳ تست شامل نرمال‌سازی دامنه و تلفن، اعتبارسنجی SSRF، فرمول امتیازدهی، قوانین انطباق و صف‌های BullMQ._

### بررسی سلامت و خطایابی تایپ‌ها

```powershell
npm run typecheck
npm run health
```

### تست سراسری و سناریوی واقعی End-to-End

```powershell
npx tsx scripts/e2e-workflow.ts
```

---

## ۵. تنظیم و فعال‌سازی هوش مصنوعی Gemini

سیستم برای کلیه عملیات CRM، ممیزی فنی وب‌سایت با Playwright، ثبت کمپین و استخراج داده **بدون نیاز به کلید Gemini به طور کامل کار می‌کند**.

جهت فعال‌سازی قابلیت تحلیل پیشرفته و نگارش متن‌های هوشمند:

1. کلید API رایگان خود را از [Google AI Studio](https://aistudio.google.com/) دریافت کنید.
2. کلید را در فایل `.env` قرار دهید:
   ```env
   GEMINI_API_KEY=AIzaSy...
   GEMINI_MODEL=gemini-3.8-flash
   ```
3. در صفحه **تنظیمات و وضعیت** پنل، دکمه «تست دود (Smoke Test)» را جهت تایید صحت کلید بزنید.

---

## ۶. پشتیبان‌گیری و بازگردانی پایگاه داده (Backup & Restore)

### تهیه پشتیبان (Backup)

```powershell
& 'C:\Program Files\PostgreSQL\18\bin\pg_dump.exe' -h 127.0.0.1 -p 5432 -U postgres -F c -b -v -f 'urumsima_backup.dump' urumsima_leads
```

### بازگردانی اطلاعات (Restore)

```powershell
& 'C:\Program Files\PostgreSQL\18\bin\pg_restore.exe' -h 127.0.0.1 -p 5432 -U postgres -d urumsima_leads -v 'urumsima_backup.dump'
```

---

## ۷. اصول امنیت و حفظ حریم خصوصی (Compliance)

- **عدم ارسال خودکار:** هیچ پیام یا ایمیلی به صورت انبوه یا خودکار ارسال نمی‌شود. سامانه تنها متن‌های مشاوره‌ای را آماده کرده و ارسال نهایی نیازمند تایید و اقدام دستی انسان است.
- **لیست عدم تماس (Suppression List):** هر کسب‌وکاری که تمایل به عدم دریافت پیام داشته باشد، بلافاصله در سیستم علامت‌گذاری شده و تولید هرگونه پیش‌نویس جدید برای آن مسدود می‌گردد (`SUPPRESSION_BLOCKED`).
- **محافظت SSRF:** کلیه درخواست‌های ممیزی از فیلتر اعتبارسنجی IPهای محلی، آدرس‌های لوپ‌بک و متادیتای سرویس‌های ابری عبور داده می‌شوند.
