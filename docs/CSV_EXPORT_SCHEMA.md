# UrumSima Opportunity Intelligence V2 — CSV Export Schema & Security

**Specification Reference:** Section 37 & Phase 12  
**Endpoint:** `GET /api/opportunities/export`

---

## 1. Security & Compliance Protections

1. **UTF-8 with Byte Order Mark (`\uFEFF`):**
   - Prepend `\uFEFF` at byte 0 of the response stream.
   - Ensures Microsoft Excel, LibreOffice Calc, Google Sheets, and Apple Numbers seamlessly display Persian, German, Arabic, and Unicode characters without garbled encodings (`mojibake`).

2. **DDE / Formula Injection Mitigation:**
   - Spreadsheet software (Excel, LibreOffice) can execute formulas starting with `=`, `+`, `-`, `@`, `\t`, or `\r`.
   - Every exported cell value is sanitized via `sanitizeCsvCell(value)`: if the string starts with any of those characters, it is prefixed with a single quote `'` to force text literal interpretation.

3. **Compliant CSV Escaping:**
   - Any cell containing commas (`,`), double quotes (`"`), newlines (`\n`), or carriage returns (`\r`) is wrapped in standard RFC 4180 double quotes, with internal quotes escaped as `""`.

4. **Field-Level Export Eligibility:**
   - Restricted internal fields, secret keys, raw unvetted payloads, and do-not-contact private suppression notes are never exported.

---

## 2. Export Field Schema

| Column Index | Field Header (Persian & English) | Type | Sample Value | Description |
|---|---|---|---|---|
| 1 | `شناسه (ID)` | String | `cm7...` | Unique CUID of the opportunity |
| 2 | `نوع فرصت (Type)` | String | `کسب‌وکار` / `پروژه / مناقصه` | Engine A vs Engine B indicator |
| 3 | `عنوان / نام کسب‌وکار (Title)` | String | `Next.js E-Commerce Redesign` | Business name or project title |
| 4 | `کشور (Country)` | String | `Germany` | Destination country |
| 5 | `کد کشور (Country Code)` | String | `DE` | ISO-3166-1 alpha-2 code |
| 6 | `شهر (City)` | String | `Berlin` | City location |
| 7 | `آدرس (Address)` | String | `Friedrichstraße 45` | Physical address |
| 8 | `وضعیت (Status)` | String | `QUALIFIED` | Pipeline lifecycle status |
| 9 | `اولویت (Priority)` | String | `HIGH` | Opportunity priority tier |
| 10 | `امتیاز ارزیابی کلی (Overall Score)` | Number | `88` | Dual scoring rating (0–100) |
| 11 | `وب‌سایت رسمی (Website URL)` | String | `https://example.com` | Official confirmed website |
| 12 | `وضعیت وب‌سایت (Website Status)` | String | `WEBSITE_CONFIRMED_EXISTS` | Website reachability state |
| 13 | `شماره تماس (Phone)` | String | `+49 30 1234567` | Verified business phone |
| 14 | `ایمیل (Email)` | String | `contact@example.com` | Verified corporate email |
| 15 | `شماره واتساپ (WhatsApp)` | String | `+49 170 1234567` | WhatsApp direct contact |
| 16 | `اینستاگرام (Instagram)` | String | `https://instagram.com/...` | Official Instagram link |
| 17 | `فیسبوک (Facebook)` | String | `https://facebook.com/...` | Official Facebook link |
| 18 | `لینکدین (LinkedIn)` | String | `https://linkedin.com/...` | Official LinkedIn company link |
| 19 | `نام کارفرما (Client Name)` | String | `Acme Corp` | Client name (for projects) |
| 20 | `موقعیت کارفرما (Client Location)` | String | `Berlin, Germany` | Client location |
| 21 | `نوع بودجه (Budget Type)` | String | `FIXED` / `RANGE` | Contract budget type |
| 22 | `حداقل بودجه (Budget Min)` | Number | `5000` | Minimum disclosed budget |
| 23 | `حداکثر بودجه (Budget Max)` | Number | `12000` | Maximum disclosed budget |
| 24 | `ارز (Currency)` | String | `EUR` | Currency code |
| 25 | `مهارت‌های مورد نیاز (Required Skills)` | String | `Next.js; React; TypeScript` | Semicolon-separated skills |
| 26 | `امتیاز فنی ممیزی (Technical Score)` | Number | `92` | Playwright technical score |
| 27 | `امتیاز سئو (SEO Score)` | Number | `85` | Playwright SEO score |
| 28 | `خلاصه هوش مصنوعی (AI Summary)` | String | `...` | Gemini strategic summary |
| 29 | `توضیح امتیاز (Score Explanation)` | String | `...` | Transparent score rationale |
| 30 | `منبع اصلی (Primary Source)` | String | `OpenStreetMap` | Ingestion source origin |
| 31 | `تاریخ کشف (Created At)` | ISO Date | `2026-11-14T...` | Initial discovery timestamp |

