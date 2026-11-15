# UrumSima Global Opportunity Monitoring Engine
## Architecture, Technical Specification & Operating Manual

---

## 1. Executive Summary & Purpose

The **Global Opportunity Monitoring Engine** is a high-reliability, continuous discovery subsystem designed to run 24/7 on an autonomous Linux VPS. Operating as the second core discovery engine of the **UrumSima Opportunity Intelligence V2** platform, its objective is to monitor publicly accessible, legally permitted online sources worldwide to discover, classify, score, and notify commercial requests for software, web, and digital development.

### Targeted Opportunity Domains
1. **Web Design & Redesign:** Modernization, CMS migrations, branding, responsive web design.
2. **Web Development & E-Commerce:** Next.js, React, Node.js, Shopify, WooCommerce, Laravel, Django, Python.
3. **Mobile App Development:** Flutter, React Native, iOS (Swift), Android (Kotlin), cross-platform solutions.
4. **Custom Software & SaaS Development:** Custom business portals, CRM/ERP backends, multi-tenant architectures.
5. **UI/UX Design & Prototyping:** Wireframing, Figma design systems, interaction design, user journey mapping.
6. **API Integration & Business Automation:** Third-party APIs, webhooks, payment gateways, workflow automations.

---

## 2. Dual-Engine Architecture & Separation of Concerns

UrumSima V2 operates two complementary, strictly isolated discovery engines:

| Dimension | Engine 1: Business Discovery Engine | Engine 2: Global Opportunity Monitoring Engine |
| :--- | :--- | :--- |
| **Focus** | Local businesses lacking websites or having deficient web presence. | Explicit, active project postings and freelance development requests. |
| **Primary Sources** | OpenStreetMap (Overpass API), Nominatim, regional business directories. | Remote project feeds, job boards, classifieds, forums, public procurement (TED). |
| **Outreach Model** | Cold outreach strictly bounded by jurisdictional compliance (German UWG/GDPR). | Warm/Inbound response to publicly advertised RFPs, gigs, and contract requests. |
| **Output Type** | `Lead` + `BusinessLeadDetails` + Opportunity records (`BUSINESS_LEAD`). | `DiscoveredListing` + `ListingSourceReference` + Opportunity records (`PROJECT_LISTING`). |
| **Execution Cadence** | Manual or scheduled batch campaigns targeting specific postal codes / regions. | Continuous 24/7 autonomous background monitoring with 18:00 Asia/Tehran daily digest. |

---

## 3. High-Level System Architecture & Flow

```
+---------------------------------------------------------------------------------------------------------+
|                                    ONLINE SOURCES & ADAPTERS                                            |
|   [Remotive API]    [Arbeitnow API]    [Upwork RSS]    [Craigslist]    [Reddit]   [HackerNews]   [TED]  |
+---------------------------------------------------------------------------------------------------------+
                                                     │
                                                     ▼
+---------------------------------------------------------------------------------------------------------+
|                                  MONITORING RUNNER & SCHEDULER                                          |
|  - Continuous Polling Loop (workers/index.ts)       - Circuit Breaker & Exponential Backoff             |
|  - Source Config State in PostgreSQL                - Checkpoint & Cursor Tracking                      |
+---------------------------------------------------------------------------------------------------------+
                                                     │
                                                     ▼
+---------------------------------------------------------------------------------------------------------+
|                                   RAW INGESTION & AUDIT TRAIL                                           |
|  - Raw Listing Snapshot saved to `DiscoveredListing` BEFORE any AI or scoring transformations          |
|  - Raw JSON metadata, HTTP provenance, raw budget string, timestamps                                    |
+---------------------------------------------------------------------------------------------------------+
                                                     │
                                                     ▼
+---------------------------------------------------------------------------------------------------------+
|                                 MULTI-SIGNAL DEDUPLICATION ENGINE                                       |
|  1. Exact Source Key + External ID match                                                                |
|  2. Canonical URL normalization & exact match                                                           |
|  3. Title token Jaccard similarity (threshold >= 85%)                                                   |
|                                                                                                         |
|  * If Duplicate: Update DiscoveredListing, append `ListingSourceReference`, DO NOT duplicate Opportunity |
|  * If New: Create canonical `Opportunity` record with `PROJECT_LISTING` type                            |
+---------------------------------------------------------------------------------------------------------+
                                                     │
                                                     ▼
+---------------------------------------------------------------------------------------------------------+
|                               MULTILINGUAL CLASSIFICATION & INTENT                                      |
|  - Primary: Gemini 3.5 Flash Lite Structured JSON Classifier (En, De, Fr, Fa, Es, etc.)                |
|  - Fallback: High-Fidelity Deterministic Multilingual Heuristic Regex Engine                             |
|  - Detects: Intent (10 types), Services (6 types), Technologies, Urgency, Budget, Persian Translations   |
+---------------------------------------------------------------------------------------------------------+
                                                     │
                                                     ▼
+---------------------------------------------------------------------------------------------------------+
|                                  COMMERCIAL SCORING ENGINE (0-100)                                      |
|  - Weighted Multi-Factor Formula (Skills 30%, Budget 20%, Client 15%, Feasibility 15%, Attractiveness)  |
|  - HARD CAP RULE: Full-time employment / Permanent hiring is capped at <= 35 points                     |
|  - Status Assigned: HIGH_PRIORITY (>= 75), QUALIFIED (60-74), LOW_FIT (36-59), UNQUALIFIED (<= 35)      |
+---------------------------------------------------------------------------------------------------------+
                                                     │
                         ┌───────────────────────────┴───────────────────────────┐
                         ▼                                                       ▼
+---------------------------------------------------+   +---------------------------------------------------+
|               IMMEDIATE NOTIFICATIONS             |   |            DAILY CONSOLIDATED CSV REPORT          |
|  - Triggered if Score >= 70                       |   |  - Scheduled at 18:00 Asia/Tehran daily           |
|  - Multi-Channel: Telegram, Email, Mock           |   |  - Exact Window: 00:00:00 to 18:00:00 Asia/Tehran |
|  - Persian Formatted Card                         |   |  - 32 Persian Column Headers                      |
|  - Strict Idempotency Key Tracking in DB          |   |  - UTF-8 with BOM for Excel compatibility         |
|                                                   |   |  - Formula Injection Sanitization (=+\-@\t\r)     |
|                                                   |   |  - Atomic Write: storage/opportunity-reports/     |
+---------------------------------------------------+   +---------------------------------------------------+
```

---

## 4. Source Adapter Framework

Each source adapter implements the standardized `ProjectSourceAdapter` interface (`src/modules/project-discovery/adapters/base.adapter.ts`):

```typescript
export interface ProjectSourceAdapter {
  readonly sourceKey: string;
  readonly displayName: string;
  readonly description: string;
  readonly defaultPollingIntervalMin: number;
  readonly countryScope: string[];
  
  checkHealth(): Promise<SourceHealthCheckResult>;
  fetchLatest(params: FetchLatestParams): Promise<FetchLatestResult>;
  normalizeListing(raw: RawProjectListing): Promise<NormalizedProjectListing>;
}
```

### Core Adapters Implemented
1. **Remotive (`remotive-projects`):** Public remote developer API querying verified contract and freelance opportunities worldwide.
2. **Arbeitnow (`arbeitnow-projects`):** European technology job and contract API filtering for remote/contract software development projects.
3. **Upwork RSS (`upwork-feed`):** Parses worldwide public RSS search queries for Web, Mobile, and Software development keywords.
4. **Craigslist Gigs (`craigslist-gigs`):** Classified RSS monitors for major global hubs (Berlin, London, Paris, New York, San Francisco) in `cpg` (computer gigs).
5. **Reddit Opportunities (`reddit-opportunities`):** Reddit JSON public feeds (`r/forhire`, `r/freelance_forhire`) filtering for `[Hiring]` posts with custom identifying User-Agent.
6. **Hacker News Freelance (`hackernews-freelance`):** Firebase API scanning official monthly "Freelancer? Seeking Freelancer?" community threads.
7. **EU Tenders Electronic Daily (`ted-procurement`):** Official European Union public procurement REST API searching CPV code `72000000` (IT and software services).
8. **Mock Project Source (`mock-project-source`):** Test harness providing controlled pagination, custom listings, error injection, and large-batch simulation.

---

## 5. Ingestion, Audit Trail & Deduplication

### Raw Persistence (`DiscoveredListing`)
Every listing retrieved from an adapter is immediately saved to the `DiscoveredListing` table before running AI classification or scoring. This guarantees:
- **Zero data loss:** Even if the AI classifier fails, network drops, or scoring throws an error, the raw data is permanently preserved in PostgreSQL.
- **Full reproducibility:** Original title, description, raw budget, source URLs, and JSON payload are preserved intact.

### Multi-Signal Deduplication Logic
The `DeduplicationService` evaluates candidates using three progressive signals:
1. **Source Key + External ID:** Exact match against existing `DiscoveredListing` records.
2. **Canonical URL Match:** Strips UTM query parameters, tracking tokens, and protocol variations. Exact match against existing listings or references.
3. **Title Token Jaccard Similarity:** Compares alphanumeric word tokens. If Jaccard coefficient $\ge 0.85$, the listing is classified as a duplicate.

### Cross-Posted Project Integrity (`ListingSourceReference`)
When a project is cross-posted across multiple platforms (e.g., Upwork, Reddit, and Craigslist):
- The first ingested listing creates the canonical `Opportunity` record.
- Subsequent duplicates attach a new `ListingSourceReference` to the existing opportunity, preserving source URLs, external IDs, and discovery timestamps without cluttering the CRM with duplicates.

---

## 6. Multilingual Classification & Intent Recognition

### Primary: Gemini Structured JSON Classifier
Uses Google Gemini (`gemini-3.5-flash-lite`) to classify raw listings into structured metadata:
- **Project Intent:** `NEW_APPLICATION_DEVELOPMENT`, `WEBSITE_REDESIGN`, `ECOMMERCE_SETUP`, `MOBILE_APP_DEVELOPMENT`, `BUG_FIX_OPTIMIZATION`, `API_INTEGRATION_AUTOMATION`, `LONG_TERM_HIRING`, `CONSULTING_ADVICE`, `GENERAL_DISCUSSION`, `OTHER`.
- **Target Services:** `WEB_DESIGN`, `WEB_DEVELOPMENT`, `MOBILE_DEVELOPMENT`, `CUSTOM_SOFTWARE`, `UI_UX_DESIGN`, `API_AUTOMATION`.
- **Technology Stack:** Normalized array of technologies (e.g., `["React", "Node.js", "PostgreSQL", "Next.js"]`).
- **Persian Summaries:** Fluent Persian translations of `titleFa` and `summaryFa` for executive decision-making.

### Fallback: Deterministic Multilingual Heuristic Classifier
If the Gemini API key is unset, rate-limited, or unavailable, the engine falls back seamlessly to a high-speed deterministic regex classifier:
- Scans multilingual keywords in English, German (`Webdesign`, `Webentwicklung`, `App Entwicklung`), French (`conception web`, `développement web`), and Persian (`طراحی سایت`, `برنامه نویسی`, `اپلیکیشن`).
- Accurately classifies employment signals vs freelance project requests.
- Generates clean Persian titles and summaries using rule-based templates.

---

## 7. Commercial Scoring System (0-100)

The `ProjectScoringEngine` computes a 6-factor commercial attractiveness score:

$$\text{Overall Score} = (S \times 0.30) + (B \times 0.20) + (C \times 0.15) + (F \times 0.15) + (A \times 0.10) + (T \times 0.10)$$

Where:
- **$S$ (Skills & Tech Stack Match - 30%):** Evaluates presence of core agency tech (React, Next.js, Node, Flutter, WordPress, Shopify, Python, Tailwind).
- **$B$ (Budget Attractiveness - 20%):** Scores extracted budget amount (high budgets $\ge \$5,000$ receive top scores; unstated budgets receive baseline 40).
- **$C$ (Client Credibility - 15%):** Verified clients, established company names, official domains.
- **$F$ (Technical Feasibility - 15%):** Clarity of requirements, absence of unrealistic scope constraints.
- **$A$ (Commercial Attractiveness - 10%):** Project intent alignment (new applications and redesigns score highest).
- **$T$ (Freshness & Recency - 10%):** Listings published within 2 hours receive full score; decays over 48 hours.

### Mandatory Hard Cap Rule
If the listing intent is classified as `LONG_TERM_HIRING` or `EMPLOYMENT_SIGNAL` (full-time employee, permanent contract, internal staff hiring):
$$\text{Overall Score} \le 35 \quad (\text{Assigned Status: } \text{UNQUALIFIED})$$
This guarantees agency resources are not wasted on recruiting advertisements.

---

## 8. Immediate Notification System

- **Trigger Threshold:** Discovered opportunities with `scoreOverall >= 70`.
- **Supported Channels:**
  - **Telegram Bot API:** Dispatches rich Persian markdown cards containing title, budget, score, tags, and direct source link.
  - **Email (SMTP/Nodemailer):** Sends clean HTML alert emails.
  - **Mock Notification Provider:** Used for automated test suites and staging environments.
- **Idempotency Guarantee:**
  - Every dispatch uses an idempotency key: `notif:<oppId>:<channel>`.
  - Dispatches are tracked in `OpportunityNotification` table with `SENT`, `FAILED`, or `SKIPPED` status.
  - Re-polling or re-scoring the same opportunity never triggers duplicate alerts.

---

## 9. 18:00 Asia/Tehran Daily Consolidated CSV Report

The daily reporting engine operates automatically at **18:00:00 Asia/Tehran** (UTC+3:30):
- **Exact Window:** Today's `00:00:00.000` to `18:00:00.000` Asia/Tehran (which corresponds to `previous_dayT20:30:00.000Z` to `current_dayT14:30:00.000Z`).
- **File Storage:** Stored atomically under `storage/opportunity-reports/YYYY/MM/opportunities_YYYY-MM-DD_tehran.csv`.
- **UTF-8 with BOM:** Prefixed with `\uFEFF` ensuring Excel on Windows and macOS opens the Persian text correctly without character corruption.
- **32 Persian Headers:**
  1. شناسه فرصت
  2. عنوان اصلی
  3. عنوان فارسی
  4. خلاصه فارسی
  5. منبع کشف
  6. شناسه خارجی منبع
  7. پیوند مستقیم منبع
  8. پیوند منبع مرجع
  9. نوع فرصت
  10. قصد و نیت پروژه
  11. خدمات مورد نیاز
  12. پشته فناوری
  13. فوریت زمانی
  14. امتیاز کل تجاری
  15. اولویت
  16. وضعیت بررسی
  17. وضعیت پروژه
  18. بودجه خام
  19. حداقل بودجه برآورد شده
  20. حداکثر بودجه برآورد شده
  21. واحد ارز
  22. نام کارفرما
  23. کشور کارفرما
  24. موقعیت مکانی کارفرما
  25. نیاز به زبان آلمانی
  26. تعداد منابع همپوشان
  27. وضعیت اعلان فوری
  28. تاریخ انتشار منبع (تهران)
  29. تاریخ کشف در سامانه (تهران)
  30. تاریخ آخرین به‌روزرسانی (تهران)
  31. توضیح امتیازدهی
  32. راهنمای اقدام و پیشنهاد
- **Formula Injection Defense:** Any cell beginning with `=`, `+`, `-`, `@`, `\t`, or `\r` is automatically prefixed with a single quote (`'`) to prevent CSV injection / remote code execution in spreadsheet software.

---

## 10. Dashboard UI & API Endpoints

The system is fully accessible via the web application dashboard at `/discover/projects`:
- **Overview Tab:** System health, active sources, today's discovered count, next 18:00 report countdown.
- **Opportunities Tab:** Live searchable, filterable list of project opportunities with status badges, score indicators, and Persian summaries.
- **Sources Tab:** Status of all 8 adapters, last check timestamp, error rate, toggle switch, manual "Check Now" button.
- **Reports Tab:** History of all generated daily reports with instant download and manual "Generate Today's Report" action.
- **Manual Campaign Tab:** Targeted manual crawl triggers.

### API Routes
- `GET /api/projects/overview` - Engine operational metrics.
- `GET /api/projects/opportunities` - Paginated project opportunities.
- `GET /api/projects/sources` - List source adapters and health.
- `POST /api/projects/sources/[key]/toggle` - Enable/disable a source adapter.
- `POST /api/projects/sources/[key]/check` - Manually trigger an immediate source check.
- `GET /api/projects/reports` - Historical daily reports list.
- `POST /api/projects/reports/generate` - Manual report trigger.
- `GET /api/projects/reports/[id]/download` - Secure CSV download stream.

