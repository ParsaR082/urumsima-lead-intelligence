# Data Sources & Discovery Providers

## 1. Provider Adapter Architecture
All business discovery providers implement the standardized `BusinessDiscoveryProvider` interface:
```typescript
export interface BusinessDiscoveryProvider {
  id: string;
  displayName: string;
  isConfigured(): boolean;
  search(input: BusinessSearchInput): Promise<ProviderBusinessResult[]>;
  testConnection?(): Promise<ProviderConnectionResult>;
}
```

## 2. Supported Providers

### A. Deterministic Fixture Provider (`fixture`)
- **Purpose:** Local, offline, reproducible testing and offline demonstrations.
- **Data:** Deterministic business records across Germany (Berlin, Munich, Stuttgart) and UAE (Dubai).
- **Configuration:** Always configured and enabled.

### B. OpenStreetMap / Overpass API (`overpass`)
- **Purpose:** Public business discovery based on global map tags (shops, workshops, commercial entities).
- **Endpoint:** Configurable via `OVERPASS_API_URL` (defaults to `https://overpass-api.de/api/interpreter`).
- **Policy:** Bounded timeouts, conservative requests, respects ODbL attribution.

### C. Google Places API (Optional)
- **Status:** Integrated adapter architecture. Configurable with `GOOGLE_PLACES_API_KEY`.
- **Policy:** Official API calls only; no Google Maps web scraping.

### D. CSV Bulk Import (`csv_import`)
- **Purpose:** Direct user-supplied lead lists with automatic column mapping, duplicate detection, and provenance tracking.

## 3. Provenance Tracking
Every discovered field stores its source provider, source record identifier/URL, and retrieval timestamp in `LeadSource.fieldProvenance`.

