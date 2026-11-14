# Testing Strategy & Verification Guide

## Test Suites

### 1. Unit Tests (Vitest)
Command:
```bash
npm test
```
Covers:
- `tests/unit/normalization.test.ts`: URL, domain, phone (including European `(0)` trunk prefix and international dial codes), business name, and ISO country code normalization.
- `tests/unit/scoring.test.ts`: Deterministic opportunity score formula, website quality penalties, and legitimacy checks.
- `tests/unit/ssrf.test.ts`: SSRF validator against loopback, AWS/GCP metadata endpoints (`169.254.169.254`), private IP subnets, non-web protocols, and DNS resolution.
- `tests/unit/gemini-validation.test.ts`: Strict Zod schema validation for structured AI recommendations.
- `tests/unit/outreach.test.ts`: Strict compliance suppression enforcement (`SUPPRESSION_BLOCKED`).

### 2. Integration Tests
Command:
```bash
npm test
```
Covers:
- `tests/integration/pipeline.test.ts`: PostgreSQL 18 database connectivity, Redis 8 PING, BullMQ job enqueue/consume, lead persistence with source provenance, and conservative deduplication.

### 3. End-to-End Workflow Verification
Command:
```bash
npx tsx scripts/e2e-workflow.ts
```
Covers the complete real user flow:
1. Health check verification (`/api/health`).
2. Admin authentication and cookie issuance (`/api/auth/login`).
3. Campaign creation with discovery job enqueueing (`/api/campaigns`).
4. Background Worker job pickup and lead discovery (3 leads discovered & saved).
5. Conservative duplicate handling.
6. Playwright Chromium headless website audit execution (scores and findings saved).
7. Consultative outreach draft generation.
8. Do-not-contact suppression enforcement.
9. UTF-8 BOM CSV export download.
10. Integration status verification.

### 4. Type Checking & Production Build
```bash
npm run typecheck
npm run build
```

