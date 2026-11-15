# UrumSima Global Opportunity Source Registry
## Comprehensive Catalog of Project Monitoring Adapters

---

## 1. Registry Architecture & Principles

The UrumSima Global Opportunity Monitoring Engine utilizes a pluggable, decoupled adapter registry (`src/modules/project-discovery/adapters/registry.ts`). Every source adapter is independently configured, tested, rate-limited, and fault-isolated.

Each registered source maintains an active configuration state in PostgreSQL (`SourceMonitoringConfig`), tracking:
- Polling interval (minutes)
- Enabled/disabled status
- Health status (`HEALTHY`, `DEGRADED`, `ERROR`, `PAUSED`)
- Consecutive failures and backoff timestamp
- Checkpoint/cursor token for incremental ingestion
- Last successful run and error message

---

## 2. Adapter Catalog & Detailed Specification

### 1. Remotive Public Projects & Contracts
- **Source Key:** `remotive-projects`
- **Adapter Class:** `RemotiveSourceAdapter` (`src/modules/project-discovery/adapters/remotive.adapter.ts`)
- **Display Name:** Remotive Public Projects & Contracts
- **Target Contract Types:** Freelance, Contract, Remote Software Engineering, Web Development
- **Country Scope:** Worldwide (Global remote)
- **Primary Technologies:** React, Node.js, Python, TypeScript, Full-stack, Devops
- **Access Method:** Public REST API (`https://remotive.com/api/remote-jobs`)
- **Authentication:** None required (Public API)
- **Rate Limit Policy:** 1 request every 15 minutes (Default interval: 30 minutes)
- **Data Freshness:** Updated hourly by upstream publisher
- **Incremental Strategy:** Timestamp-based filtering using `publication_date`
- **Operational Status:** Fully Implemented & Live Operational

### 2. Arbeitnow European Tech & Contract Opportunities
- **Source Key:** `arbeitnow-projects`
- **Adapter Class:** `ArbeitnowSourceAdapter` (`src/modules/project-discovery/adapters/arbeitnow.adapter.ts`)
- **Display Name:** Arbeitnow European Tech & Contract Opportunities
- **Target Contract Types:** Contract, Project-based, Remote/Hybrid EU Opportunities
- **Country Scope:** Germany, Austria, Switzerland, European Union, Worldwide Remote
- **Primary Technologies:** PHP, Laravel, WordPress, Python, React, Vue.js, Go
- **Access Method:** Public REST API (`https://www.arbeitnow.com/api/job-board-api`)
- **Authentication:** None required (Public API)
- **Rate Limit Policy:** 1 request every 10 minutes (Default interval: 20 minutes)
- **Data Freshness:** Real-time push from European employers
- **Incremental Strategy:** Cursor/page-based iteration
- **Operational Status:** Fully Implemented & Live Operational

### 3. Upwork Worldwide Freelance Feed
- **Source Key:** `upwork-feed`
- **Adapter Class:** `UpworkRssSourceAdapter` (`src/modules/project-discovery/adapters/upwork-rss.adapter.ts`)
- **Display Name:** Upwork Worldwide Freelance Feed
- **Target Contract Types:** Fixed-price projects, Hourly freelance, Web Design, Custom Software
- **Country Scope:** Worldwide (US, UK, EU, CA, AU, etc.)
- **Primary Technologies:** Web Design, Next.js, Mobile App, Flutter, WordPress, Shopify, E-Commerce
- **Access Method:** Public Search RSS Feeds with query parameter filtering
- **Authentication:** Standard compliant HTTP GET with user-agent
- **Rate Limit Policy:** 1 request every 15 minutes (Default interval: 25 minutes)
- **Data Freshness:** 5–15 minutes post-publication
- **Incremental Strategy:** Feed GUID matching and `pubDate` comparison
- **Operational Status:** Fully Implemented & Live Operational

### 4. Craigslist Web & Computer Gigs
- **Source Key:** `craigslist-gigs`
- **Adapter Class:** `CraigslistSourceAdapter` (`src/modules/project-discovery/adapters/craigslist.adapter.ts`)
- **Display Name:** Craigslist Web & Computer Gigs (Classifieds)
- **Target Contract Types:** Small business website design, local shop portals, script writing, bug fixes
- **Country Scope:** United States, Germany, United Kingdom, France (Multi-city: Berlin, London, Paris, New York, San Francisco)
- **Primary Technologies:** WordPress, HTML/CSS, Webmaster services, Custom PHP, E-commerce setup
- **Access Method:** Public Regional RSS Feeds (`https://<city>.craigslist.org/search/cpg?format=rss`)
- **Authentication:** None required
- **Rate Limit Policy:** Rotates across target cities with 5-second delays between hubs (Default interval: 60 minutes)
- **Data Freshness:** Hourly
- **Incremental Strategy:** Item URL hash and publication timestamp
- **Operational Status:** Fully Implemented & Live Operational

### 5. Reddit Developer Request Boards
- **Source Key:** `reddit-opportunities`
- **Adapter Class:** `RedditSourceAdapter` (`src/modules/project-discovery/adapters/reddit.adapter.ts`)
- **Display Name:** Reddit Developer Request Boards (r/forhire, r/freelance_forhire)
- **Target Contract Types:** Direct freelance hire, MVP builds, Web & Mobile development gigs
- **Country Scope:** Worldwide (predominantly North America and Europe)
- **Primary Technologies:** React, Next.js, Python, Full-Stack, Mobile Apps, Automation Scripts
- **Access Method:** Public JSON Feeds (`https://www.reddit.com/r/forhire/new.json?limit=25`)
- **Authentication:** Compliant custom User-Agent (`UrumSima-Opportunity-Intelligence/2.0 (by /u/urumsima-bot)`)
- **Rate Limit Policy:** Strict adherence to Reddit API policy (max 1 request per 30 seconds; default interval: 15 minutes)
- **Filter Heuristic:** Only ingests submissions prefixed or tagged with `[Hiring]`
- **Data Freshness:** Sub-5-minute latency
- **Incremental Strategy:** Reddit submission `name` (fullname `t3_...`) cursor
- **Operational Status:** Fully Implemented & Live Operational

### 6. Hacker News Freelance & Contract Requests
- **Source Key:** `hackernews-freelance`
- **Adapter Class:** `HackerNewsSourceAdapter` (`src/modules/project-discovery/adapters/hacker-news.adapter.ts`)
- **Display Name:** Hacker News Freelance & Contract Requests
- **Target Contract Types:** High-end startup MVPs, architecture consulting, contract software engineering
- **Country Scope:** Worldwide (Remote-first)
- **Primary Technologies:** TypeScript, Rust, Python, React, Distributed Systems, AI integration
- **Access Method:** Official Firebase REST API (`https://hacker-news.firebaseio.com/v0/`)
- **Authentication:** None required (Official public read API)
- **Rate Limit Policy:** Cached thread resolution (Default interval: 60 minutes)
- **Target Threads:** Dynamically resolves monthly "Ask HN: Freelancer? Seeking Freelancer?" and "Who is hiring?" threads
- **Data Freshness:** Updated throughout the first week of each month
- **Incremental Strategy:** Comment ID checkpoint tracking
- **Operational Status:** Fully Implemented & Live Operational

### 7. EU Tenders Electronic Daily (Public Procurement)
- **Source Key:** `ted-procurement`
- **Adapter Class:** `TedProcurementSourceAdapter` (`src/modules/project-discovery/adapters/ted-procurement.adapter.ts`)
- **Display Name:** EU Tenders Electronic Daily (Public Procurement)
- **Target Contract Types:** Formal Government & Public Sector Software RFPs, Web Portals, IT Modernization
- **Country Scope:** European Union (Germany, France, Netherlands, Sweden, Spain, etc.)
- **Primary Technologies:** Enterprise Web Development, Portals, Cloud Infrastructure, Accessibility (a11y)
- **Access Method:** Official TED European Public Procurement REST API (`https://api.ted.europa.eu/v3/notices/search`)
- **Authentication:** Public search endpoint (CPV code `72000000` - IT services)
- **Rate Limit Policy:** 1 request every 20 minutes (Default interval: 120 minutes)
- **Data Freshness:** Published daily Monday through Friday at 09:00 CET
- **Incremental Strategy:** Notice publication date window
- **Operational Status:** Fully Implemented & Live Operational

### 8. Mock Project Marketplace
- **Source Key:** `mock-project-source`
- **Adapter Class:** `MockProjectSourceAdapter` (`src/modules/project-discovery/adapters/mock-project.adapter.ts`)
- **Display Name:** Mock Project Marketplace (Test & QA Harness)
- **Target Contract Types:** Configurable simulated requests across all 6 service categories
- **Country Scope:** Worldwide, Germany, US, Remote
- **Capabilities:**
  - Dynamic listing generation
  - Error simulation (e.g. HTTP 429, 500, timeouts)
  - Configurable pagination and cursor verification
  - Scaled batch testing (verified up to 1,000 listings in single run)
- **Operational Status:** Active QA Harness

---

## 3. Summary Comparison Table

| Source Key | Protocol | Auth Req | Scope | Default Cadence | Upstream Resilience | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `remotive-projects` | REST JSON | None | Global Remote | 30 min | Exponential backoff | Live Active |
| `arbeitnow-projects` | REST JSON | None | EU / Remote | 20 min | Exponential backoff | Live Active |
| `upwork-feed` | RSS XML | None | Worldwide | 25 min | Exponential backoff | Live Active |
| `craigslist-gigs` | RSS XML | None | US / EU Hubs | 60 min | Multi-hub delay | Live Active |
| `reddit-opportunities` | REST JSON | Custom UA | Worldwide | 15 min | Reddit rate limiter | Live Active |
| `hackernews-freelance` | Firebase REST | None | Remote / Startups | 60 min | Thread cache | Live Active |
| `ted-procurement` | REST JSON | None | European Union | 120 min | Windowed query | Live Active |
| `mock-project-source` | In-Memory | None | Synthetic | Configurable | Error injection | Test Harness |

---

## 4. Source Registration & Database Synchronization

On application bootstrap and worker startup, `ProjectSourceRegistry.syncDatabaseConfigs()` executes automatically:
- Registers all active adapters.
- Creates missing `SourceMonitoringConfig` rows in PostgreSQL if they do not yet exist.
- Preserves administrator modifications to polling intervals or enabled states.
- Ensures all sources can be toggled or tested on-demand via the dashboard at `/discover/projects`.

