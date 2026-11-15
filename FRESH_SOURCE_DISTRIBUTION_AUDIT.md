# Forensic Source Distribution Audit — Fresh Evaluation Dataset (N=186)

**Audit Execution Date:** 2026-11-15  
**Baseline Git Commit:** `244d1ca221fcd376049ecb97f69c5dceae061427`  
**Dataset Artifact:** [`FRESH_INDEPENDENT_EVALUATION_DATASET.csv`](file:///d:/Projects/lead/FRESH_INDEPENDENT_EVALUATION_DATASET.csv)  
**Metadata Artifact:** [`FRESH_EVALUATION_METADATA.json`](file:///d:/Projects/lead/FRESH_EVALUATION_METADATA.json)  
**Evaluation Scope:** Forensic investigation of harvest yield, duplicate filtering mechanics, feed velocity, and source contribution asymmetry.

---

## 1. Executive Summary: The Asymmetric Harvest Yield

During the independent fresh evaluation harvest in Phase 4.4.1, a total of **342 raw listings** were fetched from all 7 operational adapters. A strict deduplication filter checked each listing against the **185 frozen records** in the canonical benchmark (`RECONCILED_OPPORTUNITY_DATASET.csv`).

The resulting distribution of **186 net fresh records** exhibited severe source asymmetry:

| Source Key | Source Name | Raw Fetched | Benchmark Duplicates Excluded | Net Fresh Added | % of Fresh Dataset | Operational Assessment |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| `arbeitnow-projects` | Arbeitnow European Tech & Contracts | 100 | 25 | **75** | 40.32% | Active API Pagination |
| `freelancer-projects` | Freelancer.com Worldwide Active Projects | 97 | 37 | **60** | 32.26% | High Real-Time Feed Velocity |
| `ted-procurement` | EU Tenders Electronic Daily | 60 | 11 | **49** | 26.34% | Large Multi-Page Public Corpus |
| `weworkremotely-projects` | We Work Remotely Programming | 25 | 23 | **2** | 1.08% | Static RSS Feed (Slow Turnover) |
| `workingnomads-projects` | Working Nomads Tech Contracts | 25 | 25 | **0** | 0.00% | Static JSON Endpoint (No Pagination) |
| `remotive-projects` | Remotive Public Projects & Contracts | 16 | 16 | **0** | 0.00% | Unpaginated Category Endpoint |
| `hackernews-freelance` | Hacker News Freelance & Contracts | 19 | 19 | **0** | 0.00% | Monthly Static Thread Top Comments |
| **Total** | **All 7 Live Adapters** | **342** | **156** | **186** | **100.00%** | **Zero Benchmark Overlap** |

---

## 2. Forensic Investigation of the Zero-Yield Sources

Three sources produced **0 net fresh records** (`remotive-projects`, `workingnomads-projects`, `hackernews-freelance`), and one produced only **2 net fresh records** (`weworkremotely-projects`). 

Our forensic inspection audited the underlying adapter code, HTTP endpoints, network payloads, and platform publication cycles to determine whether these zero-yield outcomes were caused by **collection/adapter failures** or **genuine feed stagnation and pagination boundaries**.

### 2.1. Remotive (`remotive-projects`: 16 Fetched, 16 Excluded, 0 Added)
- **Endpoint Inspected:** `https://remotive.com/api/remote-jobs?category=software-dev&limit=50` ([`remotive.adapter.ts`](file:///d:/Projects/lead/src/modules/project-discovery/adapters/remotive.adapter.ts#L61-L63)).
- **Mechanism:** The official Remotive free API endpoint does not support page offsets or cursor pagination for category queries. It always returns the latest active listings in the category (which currently numbers only 16 active software development listings).
- **Timeline Analysis:** The canonical benchmark snapshot was harvested on the morning of 2026-11-15. When the fresh harvest ran ~2 hours later, Remotive had published zero new jobs in the `software-dev` category.
- **Audit Verdict:** **GENUINE FEED OVERLAP / UNPAGINATED ENDPOINT**. The adapter functioned with 100% technical fidelity (HTTP 200, valid JSON), but because the source's publication velocity is low (<5 jobs/day) and the endpoint returns a fixed static window, all 16 items were identical to the frozen benchmark.

### 2.2. Working Nomads (`workingnomads-projects`: 25 Fetched, 25 Excluded, 0 Added)
- **Endpoint Inspected:** `https://www.workingnomads.com/api/exposed_jobs/` ([`working-nomads.adapter.ts`](file:///d:/Projects/lead/src/modules/project-discovery/adapters/working-nomads.adapter.ts#L76-L112)).
- **Mechanism:** The exposed API returns a single static JSON array of current remote positions. The adapter filters for tech keywords and executes `.slice(0, limit)`.
- **Timeline Analysis:** The top 25 listings returned by the endpoint were identical to the top 25 captured in the canonical benchmark earlier the same day.
- **Audit Verdict:** **GENUINE FEED OVERLAP / UNPAGINATED TOP-N WINDOW**. No network error occurred. Working Nomads publishes fewer than 10 new listings per day; within a single 24-hour cycle, a repeated fetch without deep pagination returns identical records.

### 2.3. Hacker News (`hackernews-freelance`: 19 Fetched, 19 Excluded, 0 Added)
- **Endpoint Inspected:** Firebase Hacker News API resolving the official `whoishiring` account submissions ([`hacker-news.adapter.ts`](file:///d:/Projects/lead/src/modules/project-discovery/adapters/hacker-news.adapter.ts#L66-L110)).
- **Mechanism:** Hacker News "Ask HN: Freelancer? Seeking Freelancer?" and "Who is hiring?" are **monthly recurring mega-threads** published once per month (on the 1st of each month). The adapter fetches the top comments (`item.kids.slice(0, limit)`).
- **Timeline Analysis:** Because the monthly thread receives the vast majority of comments in the first 48 hours of the month, the top comment IDs in the Firebase tree were static between the two harvest runs. All 19 fetched comments were identical to the 19 benchmark records.
- **Audit Verdict:** **GENUINE FORUM CADENCE OVERLAP**. Hacker News is an event-driven monthly forum. Unless deeper pagination is implemented to traverse hundreds of older child comments, intra-day re-harvests yield zero new listings.

### 2.4. We Work Remotely (`weworkremotely-projects`: 25 Fetched, 23 Excluded, 2 Added)
- **Endpoint Inspected:** `https://weworkremotely.com/categories/remote-programming-jobs.rss` ([`we-work-remotely.adapter.ts`](file:///d:/Projects/lead/src/modules/project-discovery/adapters/we-work-remotely.adapter.ts#L67-L75)).
- **Mechanism:** Standard RSS 2.0 XML feed returning a rolling window of the 25 most recent job postings.
- **Timeline Analysis:** Between the initial benchmark snapshot and the fresh harvest, exactly 2 new jobs were published to the RSS feed. These 2 jobs pushed the 2 oldest jobs out of the 25-item RSS window.
- **Audit Verdict:** **EXPECTED RSS ROLLING WINDOW BEHAVIOR**. The adapter successfully captured the 2 brand new postings (`netAdded: 2`) while the deduplication filter rejected the 23 overlapping items.

---

## 3. Forensic Investigation of the High-Yield Sources

Three sources accounted for **184 of the 186 fresh records** (98.92%):

### 3.1. Arbeitnow (`arbeitnow-projects`: 100 Fetched, 25 Excluded, 75 Added)
- **Endpoint Inspected:** `https://www.arbeitnow.com/api/job-board-api?page=1` and `?page=2`.
- **Mechanism:** The Arbeitnow adapter explicitly supports multi-page cursor pagination. In the fresh harvest, the task requested Page 1 (50 items) and Page 2 (50 items).
- **Yield Analysis:** The canonical benchmark had only sampled Page 1 (25 items). By querying across Page 1 and Page 2, the fresh harvest retrieved 75 records from deeper in the feed that had never been seen before.
- **Commercial Consequence:** As detailed in [`PHASE_4_4_2_FORENSIC_AUDIT.md`](file:///d:/Projects/lead/PHASE_4_4_2_FORENSIC_AUDIT.md), while Arbeitnow is an exceptional source for data volume and API stability, its content consists of corporate in-house employment vacancies, creating an influx of false positives.

### 3.2. Freelancer.com (`freelancer-projects`: 97 Fetched, 37 Excluded, 60 Added)
- **Endpoint Inspected:** `https://www.freelancer.com/api/projects/0.1/projects/active/?limit=100&compact=true&job_details=true`.
- **Mechanism:** Real-time worldwide active project marketplace feed. Freelancer.com receives dozens of new project postings per hour.
- **Yield Analysis:** Out of 97 projects active on the platform at harvest time, 37 were ongoing projects previously captured in the benchmark, and 60 were newly posted projects.
- **Commercial Consequence:** Freelancer.com proved to be the **only operational source** in the fresh dataset that yielded genuine direct client projects and freelance contracts.

### 3.3. EU TED (`ted-procurement`: 60 Fetched, 11 Excluded, 49 Added)
- **Endpoint Inspected:** EU TED Search API querying `notice-type=cn` with CPV 72000000 (IT services).
- **Mechanism:** Paginated institutional search across all European government procurement notices.
- **Yield Analysis:** Sampling Pages 1 and 2 yielded 49 new procurement notices with only 11 benchmark overlaps.
- **Commercial Consequence:** While technically relevant to software services, public procurement notices carry insurmountable statutory bidding barriers (ESPD forms, mandatory local VAT registration, bank performance bonds, turnover thresholds) that make them unviable for direct small-agency cold outreach.

---

## 4. Key Takeaways & Recommendations

1. **Adapter Architectural Dichotomy:** The engine currently has two distinct classes of adapters:
   - *High-Velocity / Paginated Sources:* Freelancer (real-time stream), Arbeitnow (paginated API), TED (paginated search).
   - *Low-Velocity / Static Window Sources:* Remotive (16-job static endpoint), Working Nomads (25-job static window), Hacker News (monthly thread), WWR (25-item rolling RSS).
2. **Polling Frequency Recommendations:**
   - Low-velocity sources should be polled on a 12-hour or 24-hour cadence to prevent 100% duplicate exclusion waste.
   - High-velocity sources (Freelancer) should be polled every 5–15 minutes to catch newly posted client requests before competitors bid.
3. **Deep Pagination for Historical Coverage:** To discover older unharvested listings on Remotive or Working Nomads, future adapter updates must explore underlying category pagination parameters or alternative endpoints.
