# UrumSima Lead Intelligence — System Architecture

## Overview
UrumSima Lead Intelligence is a private, local-first lead discovery, website intelligence, qualification, and outreach-preparation platform built specifically for UrumSima web agency operations.

```mermaid
flowchart TD
    User["User / Browser"] --> NextUI["Next.js 15 App Router (UI / Dashboard / Actions)"]
    NextUI --> Prisma["Prisma ORM (PostgreSQL 18)"]
    NextUI --> BullMQ["BullMQ Queues (Redis 8)"]
    
    subgraph BackgroundWorker["Separate Background Worker Process"]
        DiscoveryWorker["Discovery Worker"]
        AuditWorker["Audit Worker (Playwright Chromium)"]
        AiWorker["AI Worker (@google/genai)"]
    end
    
    BullMQ --> DiscoveryWorker
    BullMQ --> AuditWorker
    BullMQ --> AiWorker
    
    DiscoveryWorker --> Overpass["OpenStreetMap / Overpass API"]
    DiscoveryWorker --> Fixtures["Deterministic Fixture Provider"]
    DiscoveryWorker --> Prisma
    
    AuditWorker --> SSRF["SSRF Protection & Safe DNS"]
    SSRF --> TargetSites["Public Target Websites"]
    AuditWorker --> Screenshots["storage/screenshots/"]
    AuditWorker --> Prisma
    
    AiWorker --> GeminiAPI["Google Gemini API (gemini-3.8-flash)"]
    AiWorker --> Prisma
```

## Runtime Architecture

1. **Web Application (Next.js 15 + React 19 + TypeScript):**
   - App Router with server-side authentication (`urumsima_session` HMAC-signed cookie).
   - Server components for real database-backed KPIs and dashboard charts.
   - Client components for interactive CRM, campaign creation, and live modals.

2. **Database (PostgreSQL 18):**
   - Stores normalized Leads, Provenance Sources, Website Audits, AI Analyses, Contacts, Activities, and Outreach Drafts.
   - 15 relational tables with indexing on domains, names, and status codes.

3. **Job Queue (Redis 8.10 + BullMQ):**
   - Decouples long-running crawling, API fetching, and browser audits from HTTP requests.
   - Queues: `discovery`, `website-audit`, `ai-analysis`, `maintenance`.

4. **Background Worker (Node.js TypeScript Process):**
   - Dedicated standalone process (`workers/index.ts`).
   - Implements bounded retries with exponential backoff and error tracking in `JobRun`.

