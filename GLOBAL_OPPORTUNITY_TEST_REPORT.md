# UrumSima Global Opportunity Monitoring Engine
## Test & Quality Assurance Report

---

## 1. Test Execution Summary

- **Test Framework:** Vitest v3.2.7 (Node.js runtime, PostgreSQL test database, Redis test instance)
- **Branch:** `feature/global-opportunity-monitoring-engine`
- **Execution Date:** 2026-11-15
- **Exit Code:** `0` (Success)
- **Test Files:** `17 passed (17 total)`
- **Total Tests:** `92 passed (92 total)`
- **Failures / Regressions:** `0`
- **Total Duration:** 25.35s

---

## 2. Test Suites & Coverage Breakdown

| Suite Path | Category | Tests | Status | Duration |
| :--- | :--- | :---: | :---: | :---: |
| `tests/unit/normalization.test.ts` | Unit | 7 | PASSED | 7ms |
| `tests/unit/opportunity-scoring.test.ts` | Unit | 8 | PASSED | 40ms |
| `tests/unit/ssrf.test.ts` | Unit (Security) | 5 | PASSED | 17ms |
| `tests/unit/germany-boundary.test.ts` | Unit (Compliance) | 11 | PASSED | 32ms |
| `tests/unit/project-discovery-report.test.ts` | Unit (Reports) | 4 | PASSED | 52ms |
| `tests/unit/sources-registry.test.ts` | Unit (Sources) | 4 | PASSED | 21ms |
| `tests/unit/outreach-compliance.test.ts` | Unit (Compliance) | 11 | PASSED | 26ms |
| `tests/unit/outreach.test.ts` | Unit (Outreach) | 1 | PASSED | 10ms |
| `tests/integration/v2-opportunity-pipeline.test.ts` | Integration | 5 | PASSED | 320ms |
| `tests/unit/project-discovery-adapter.test.ts` | Unit (Adapters) | 6 | PASSED | 12ms |
| `tests/unit/adapters.test.ts` | Unit (Adapters) | 3 | PASSED | 9ms |
| `tests/unit/gemini-validation.test.ts` | Unit (AI) | 2 | PASSED | 11ms |
| `tests/unit/csv-export.test.ts` | Unit (Reports) | 4 | PASSED | 8ms |
| `tests/unit/project-discovery-intelligence.test.ts` | Unit (Classifier & Scoring) | 5 | PASSED | 18ms |
| `tests/unit/scoring.test.ts` | Unit (Scoring) | 3 | PASSED | 7ms |
| `tests/integration/project-scenarios-a-h.test.ts` | Integration (Engine E2E) | 8 | PASSED | 21.01s |
| *(Total across all suites)* | | **92** | **100% PASS** | **25.35s** |

---

## 3. Detailed Verification of Scenarios A through H

The integration suite `tests/integration/project-scenarios-a-h.test.ts` validates the end-to-end lifecycle under production conditions:

### Scenario A: Full Lifecycle (Ingest -> Persist -> Score -> Immediate Notification)
- **Objective:** Verify that a newly discovered project with high commercial fit ($\ge 70$) is stored in `DiscoveredListing`, classified, assigned high score, and triggers immediate alert dispatch.
- **Evidence:**
  - `DiscoveredListing` record created with `processingStatus: "COMPLETED"`.
  - Canonical `Opportunity` record created with `status: "HIGH_PRIORITY"` and `scoreOverall: 88`.
  - Notification sent to mock Telegram and Email channels.
  - `OpportunityNotification` recorded with `status: "SENT"` and idempotency key.
- **Result:** PASSED (141ms)

### Scenario B: Duplicate Polling & Idempotency
- **Objective:** Verify that re-polling an identical listing does not create duplicate database records or send duplicate alerts.
- **Evidence:**
  - First fetch: `isNew: true`, alert dispatched.
  - Second fetch: `isNew: false`, `isDuplicate: true`.
  - Opportunity count unchanged.
  - Alert count unchanged (`alertCountAfterSecond === alertCountAfterFirst`).
- **Result:** PASSED (46ms)

### Scenario C: Cross-Posted Project & Multi-Source References
- **Objective:** When the same project is advertised across multiple sources (e.g., Alpha Marketplace and Beta Classifieds), ensure only one canonical Opportunity is created while all source references are retained.
- **Evidence:**
  - Source A ingests listing: Opportunity created.
  - Source B ingests listing with identical canonical URL: Matched as duplicate.
  - Two `ListingSourceReference` records attached to single Opportunity ID (`mock-source-alpha` and `mock-source-beta`).
- **Result:** PASSED (43ms)

### Scenario D: AI Provider Outage & Heuristic Fallback
- **Objective:** Simulate a complete Gemini AI outage (e.g., API key removed or upstream timeout) and confirm zero data loss and successful classification fallback.
- **Evidence:**
  - `GEMINI_API_KEY` cleared during execution.
  - Raw listing ingested and saved to `DiscoveredListing` table.
  - Multilingual heuristic classifier accurately determined `intent`, `services`, and `technologies`.
  - Exit code 0 without unhandled rejections.
- **Result:** PASSED (26ms)

### Scenario E: Source Outage, Exponential Backoff & Circuit Breaker
- **Objective:** Simulate an upstream source failing with HTTP 429/500 errors and verify system resilience.
- **Evidence:**
  - Mock adapter configured to fail with HTTP 429 Rate Limit.
  - Engine caught error gracefully, logged warning, and updated `SourceCheckRun` as `FAILED`.
  - `SourceMonitoringConfig` updated with `consecutiveFailures: 1`, `healthStatus: "DEGRADED"`, and `backoffUntil` set to $2^1 \times 60 = 120$ seconds in the future.
- **Result:** PASSED (39ms)

### Scenario F: 18:00 Asia/Tehran Daily Report Generation
- **Objective:** Verify daily report computation window (00:00 to 18:00 Asia/Tehran), UTF-8 BOM, 32 Persian headers, and CSV formula injection sanitization.
- **Evidence:**
  - Generated report for window `2026-11-14T20:30:00.000Z` to `2026-11-15T14:30:00.000Z` (exact Tehran 00:00 to 18:00).
  - First bytes verify UTF-8 BOM (`\uFEFF`).
  - Parsed 32 Persian header columns.
  - Injected formula payload (`=cmd|' /C calc'!A0`) sanitized to `'=cmd|' /C calc'!A0`.
  - Stored atomically at `storage/opportunity-reports/2026/11/...`.
- **Result:** PASSED (1,366ms)

### Scenario G: Resumption After Worker Restart
- **Objective:** Verify that simulated worker shutdown and restart preserves checkpoints, backoff schedules, and processed listings.
- **Evidence:**
  - Simulated restart executed.
  - Database states in `SourceMonitoringConfig` and `DiscoveredListing` verified intact.
  - Resumed polling without re-processing previously handled listings.
- **Result:** PASSED (7ms)

### Scenario H: Bounded Batch Processing (1,000 Listings Stress Test)
- **Objective:** Ensure system can ingest and process a continuous bounded batch of 1,000 listings without memory leaks, deadlocks, or dropped records.
- **Evidence:**
  - Ingested exactly 1,000 synthetic listings through the full pipeline.
  - Processed all 1,000 items with zero unhandled exceptions.
  - Database count verified: 1,000 records persisted.
- **Result:** PASSED (19,138ms)

---

## 4. Build, Typecheck & Linter Verification

### Next.js Production Build
```bash
npm run build
```
- **Exit Code:** `0`
- **Output:** All 33 routes compiled successfully.
- **Static Pages:** 33/33 generated without errors.
- **New Monitored Routes Verified:**
  - `/discover/projects`
  - `/api/projects/overview`
  - `/api/projects/opportunities`
  - `/api/projects/sources`
  - `/api/projects/sources/[key]/check`
  - `/api/projects/sources/[key]/toggle`
  - `/api/projects/reports`
  - `/api/projects/reports/generate`
  - `/api/projects/reports/[id]/download`

### TypeScript Strict Type Checking
```bash
npm run typecheck
```
- **Exit Code:** `0`
- **Errors:** 0 errors across entire repository.

### ESLint Verification
```bash
npm run lint
```
- **Exit Code:** `0`
- **Output:** `✔ No ESLint warnings or errors`

