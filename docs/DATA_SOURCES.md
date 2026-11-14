# UrumSima Opportunity Intelligence V2 — Data Sources Catalog

**Specification Reference:** Section 31 (`URUMSIMA_OPPORTUNITY_INTELLIGENCE_V2_SPEC.md`)  
**Registry Size:** 53 Canonical Sources Seeded in `SourceRegistry`

---

## 1. Source Classification Matrix

Every source is honestly classified with its official access mode, authentication requirements, and legal compliance boundaries.

| Source ID | Display Name | Domain | Access Mode | Cost Category | Auth Type | Country Coverage |
|---|---|---|---|---|---|---|
| **BIZ-F01** | OpenStreetMap / Nominatim / Overpass | business | `AVAILABLE_API` | FREE | NONE | GLOBAL |
| **BIZ-F02** | Wikidata SPARQL Public Knowledge Graph | business | `AVAILABLE_API` | FREE | NONE | GLOBAL |
| **BIZ-F03** | UK Companies House Public Data API | business | `AVAILABLE_API` | FREE | API_KEY | GB |
| **BIZ-F04** | US SEC EDGAR Company Submissions & Filings | business | `AVAILABLE_API` | FREE | NONE | US |
| **BIZ-F05** | OpenCorporates Public Data Portal | business | `AVAILABLE_API` | FREE | API_KEY | GLOBAL |
| **BIZ-F06** | French INSEE SIRENE Enterprise Directory | business | `AVAILABLE_API` | FREE | NONE | FR |
| **BIZ-F07** | German Handelsregister Public Notice Portal | business | `MANUAL_IMPORT_ONLY` | FREE | NONE | DE |
| **BIZ-F08** | Australian Business Register (ABR) | business | `AVAILABLE_API` | FREE | NONE | AU |
| **BIZ-F09** | Canadian Federal Corporations Database | business | `AVAILABLE_DATASET` | FREE | NONE | CA |
| **BIZ-F10** | Swiss Central Business Name Index (ZEFIX) | business | `AVAILABLE_API` | FREE | NONE | CH |
| **BIZ-P01** | Google Places API (New) | business | `AVAILABLE_API` | PAID_USAGE | API_KEY | GLOBAL |
| **BIZ-P02** | Yelp Fusion Official Business API | business | `AVAILABLE_API` | PAID_USAGE | API_KEY | US, CA, EU |
| **BIZ-P03** | Foursquare Places API | business | `AVAILABLE_API` | PAID_USAGE | API_KEY | GLOBAL |
| **BIZ-P04** | Mapbox Geocoding & Places Search | business | `AVAILABLE_API` | PAID_USAGE | API_KEY | GLOBAL |
| **BIZ-P05** | TomTom Places Search API | business | `AVAILABLE_API` | PAID_USAGE | API_KEY | GLOBAL |
| **PRJ-F01** | US SAM.gov Contract Opportunities | procurement | `AVAILABLE_API` | FREE | API_KEY | US |
| **PRJ-F02** | Tenders Electronic Daily (EU TED Public Procurement) | procurement | `AVAILABLE_API` | FREE | NONE | EU, GLOBAL |
| **PRJ-F03** | UK Contracts Finder & Find a Tender | procurement | `AVAILABLE_API` | FREE | NONE | GB |
| **PRJ-F04** | Remotive Remote Software Feeds | project | `AVAILABLE_FEED` | FREE | NONE | GLOBAL |
| **PRJ-F05** | Arbeitnow European Tech Opportunities | project | `AVAILABLE_FEED` | FREE | NONE | EU, GLOBAL |
| **PRJ-F06** | We Work Remotely Feeds | project | `AVAILABLE_FEED` | FREE | NONE | GLOBAL |
| **PRJ-M01** | Upwork Public Listings | project | `MANUAL_RESEARCH_ONLY` | MANUAL | NONE | GLOBAL |
| **PRJ-M02** | Freelancer.com Public Projects | project | `MANUAL_RESEARCH_ONLY` | MANUAL | NONE | GLOBAL |
| **PRJ-M03** | Guru.com Public Projects | project | `MANUAL_RESEARCH_ONLY` | MANUAL | NONE | GLOBAL |
| **PRJ-M04** | PeoplePerHour Project Listings | project | `MANUAL_RESEARCH_ONLY` | MANUAL | NONE | GLOBAL |
| **AUD-F01** | Playwright Local Chromium Verification Engine | audit | `AVAILABLE_API` | FREE | NONE | GLOBAL |
| **AI-F01** | Google Gemini Official GenAI SDK | ai | `AVAILABLE_API` | PAID_USAGE | API_KEY | GLOBAL |
| **WEB-P01** | Tavily AI Web Research Engine | web_search | `AVAILABLE_API` | PAID_USAGE | API_KEY | GLOBAL |

---

## 2. Active Adapters Implemented

The application currently has active runtime adapters registered in `src/modules/sources/adapters/`:

1. **`BIZ-F01` (OpenStreetMap / Overpass / Nominatim):** Live multi-term geographic discovery across Berlin, Munich, Dubai, Tehran, London, Paris, and worldwide. Includes automated extraction of website, phone, Instagram, Facebook, and WhatsApp.
2. **`BIZ-F02` (Wikidata SPARQL):** Live entity query for commercial organizations and enterprises.
3. **`BIZ-F04` (SEC EDGAR):** Public company filings and directory search.
4. **`PRJ-F02` (EU TED):** European procurement notices and IT tenders.
5. **`PRJ-F04` (Remotive):** Global remote software and web engineering contracts.
6. **`PRJ-F05` (Arbeitnow):** European software projects.
7. **`FIXTURE-BIZ` & `FIXTURE-PRJ`:** Deterministic offline fixtures for CI/CD and offline verification.
8. **`AUD-F01` (Playwright Local Audit):** Fully local headless browser verifying reachability, TTFB, HTTPS, Core Web Vitals, and contact channels.
9. **`AI-F01` (Gemini API):** Google Gemini 3.5/3.8 Flash for evidence-based business gap analysis and technical RFP proposals.
