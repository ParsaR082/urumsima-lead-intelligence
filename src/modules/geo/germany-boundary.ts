/**
 * UrumSima Opportunity Intelligence V2 — Authoritative Germany Boundary Validator
 *
 * Implements rigorous geographic validation:
 * 1. Preliminary Bounding Box filter (inexpensive sanity check: lat 47.0-55.2, lon 5.8-15.2).
 * 2. High-precision Point-in-Polygon (Ray casting) against the 16 Bundesländer boundary polygons.
 * 3. Country code enforcement (country_code === 'de').
 * 4. Contradictory evidence rejection (e.g. country_code 'de' but coordinates in Austria).
 * 5. Strict rejection of ambiguous or unverified country status (city name alone is never proof).
 */

import compactStates from "./germany-polygons.json";

export interface GeographicValidationResult {
  isValid: boolean;
  isInsideBoundary: boolean;
  countryCodeMatched: boolean;
  status: "VERIFIED_GERMAN" | "REJECTED_FOREIGN" | "CONTRADICTORY_EVIDENCE" | "INSUFFICIENT_DATA";
  evidence: string;
  federalState?: string;
  boundaryMethod: "RAYCASTING_POLYGON" | "BBOX_FILTER" | "POSTAL_FALLBACK" | "NONE";
  coordinates: { lat: number; lon: number } | null;
}

interface StatePolygon {
  state: string;
  rings: [number, number][][]; // [lon, lat][]
}

const states = compactStates as StatePolygon[];

/**
 * Standard Ray casting algorithm for 2D Point-in-Polygon
 */
function isPointInPolygonRing(point: [number, number], ring: [number, number][]): boolean {
  const x = point[0]; // lon
  const y = point[1]; // lat
  let inside = false;

  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];

    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }

  return inside;
}

/**
 * Validates whether a coordinate (lat, lon) lies within the national boundary of Germany
 */
export function isCoordinateInGermany(
  lat: number,
  lon: number
): { inside: boolean; federalState?: string; reason: string } {
  // Step 1: Preliminary bounding box filter (fast reject)
  // Germany extremes: South ~47.27, North ~55.06, West ~5.86, East ~15.04
  if (lat < 47.0 || lat > 55.2 || lon < 5.8 || lon > 15.2) {
    return {
      inside: false,
      reason: `Coordinates (${lat.toFixed(4)}, ${lon.toFixed(4)}) lie outside Germany bounding box [47.0..55.2 N, 5.8..15.2 E]`,
    };
  }

  // Step 2: Authoritative Point-in-Polygon against the 16 German federal states
  const pt: [number, number] = [lon, lat];

  for (const state of states) {
    for (const ring of state.rings) {
      if (isPointInPolygonRing(pt, ring)) {
        return {
          inside: true,
          federalState: state.state,
          reason: `Coordinates verified inside authoritative boundary of Germany (Land: ${state.state})`,
        };
      }
    }
  }

  return {
    inside: false,
    reason: `Coordinates (${lat.toFixed(4)}, ${lon.toFixed(4)}) fall outside all 16 German federal state boundary polygons`,
  };
}

/**
 * Master geographic validation method for business discovery and ingestion
 */
export function validateGermanGeography(params: {
  lat?: number | null;
  lon?: number | null;
  countryCode?: string | null;
  countryName?: string | null;
  city?: string | null;
  address?: string | null;
  postalCode?: string | null;
}): GeographicValidationResult {
  const cCode = (params.countryCode || "").trim().toUpperCase();
  const cName = (params.countryName || "").trim().toLowerCase();

  const hasCoords =
    params.lat !== undefined &&
    params.lat !== null &&
    !isNaN(Number(params.lat)) &&
    params.lon !== undefined &&
    params.lon !== null &&
    !isNaN(Number(params.lon));

  const lat = hasCoords ? Number(params.lat) : null;
  const lon = hasCoords ? Number(params.lon) : null;

  // 1. Explicit foreign country code provided
  if (cCode && cCode !== "DE") {
    return {
      isValid: false,
      isInsideBoundary: false,
      countryCodeMatched: false,
      status: "REJECTED_FOREIGN",
      evidence: `Provider country code "${cCode}" indicates foreign territory outside Germany.`,
      boundaryMethod: "NONE",
      coordinates: hasCoords ? { lat: lat!, lon: lon! } : null,
    };
  }

  // 2. Explicit foreign country name provided
  if (
    cName &&
    !cName.includes("deutschland") &&
    !cName.includes("germany") &&
    !cName.includes("allemagne")
  ) {
    return {
      isValid: false,
      isInsideBoundary: false,
      countryCodeMatched: false,
      status: "REJECTED_FOREIGN",
      evidence: `Provider country name "${params.countryName}" is not Germany.`,
      boundaryMethod: "NONE",
      coordinates: hasCoords ? { lat: lat!, lon: lon! } : null,
    };
  }

  // 3. Coordinates are available: validate with polygon
  if (hasCoords) {
    const polyCheck = isCoordinateInGermany(lat!, lon!);

    if (!polyCheck.inside) {
      // Contradictory evidence: claimed DE but coordinates are foreign
      if (cCode === "DE" || cName.includes("deutschland") || cName.includes("germany")) {
        return {
          isValid: false,
          isInsideBoundary: false,
          countryCodeMatched: true,
          status: "CONTRADICTORY_EVIDENCE",
          evidence: `Contradictory evidence: Record claims country=DE but coordinates (${lat!.toFixed(4)}, ${lon!.toFixed(4)}) fall outside German national territory (${polyCheck.reason}).`,
          boundaryMethod: "RAYCASTING_POLYGON",
          coordinates: { lat: lat!, lon: lon! },
        };
      }

      return {
        isValid: false,
        isInsideBoundary: false,
        countryCodeMatched: false,
        status: "REJECTED_FOREIGN",
        evidence: `Coordinates (${lat!.toFixed(4)}, ${lon!.toFixed(4)}) lie outside Germany (${polyCheck.reason}).`,
        boundaryMethod: "RAYCASTING_POLYGON",
        coordinates: { lat: lat!, lon: lon! },
      };
    }

    // Inside polygon and no contradictory country code
    return {
      isValid: true,
      isInsideBoundary: true,
      countryCodeMatched: cCode === "DE" || Boolean(cName),
      status: "VERIFIED_GERMAN",
      evidence: `Coordinates (${lat!.toFixed(4)}, ${lon!.toFixed(4)}) verified inside ${polyCheck.federalState}, Germany.`,
      federalState: polyCheck.federalState,
      boundaryMethod: "RAYCASTING_POLYGON",
      coordinates: { lat: lat!, lon: lon! },
    };
  }

  // 4. Coordinates missing: check postal code and country details
  const postal = (params.postalCode || "").trim();
  const address = (params.address || "").toLowerCase();
  const isGermanPlz = /^[0-9]{5}$/.test(postal);

  if (isGermanPlz && (cCode === "DE" || address.includes("deutschland") || address.includes("germany"))) {
    return {
      isValid: true,
      isInsideBoundary: false,
      countryCodeMatched: true,
      status: "VERIFIED_GERMAN",
      evidence: `Verified German 5-digit postal code (PLZ: ${postal}) with Germany country attribution.`,
      boundaryMethod: "POSTAL_FALLBACK",
      coordinates: null,
    };
  }

  // 5. Incomplete / Ambiguous data (never accept city name alone!)
  return {
    isValid: false,
    isInsideBoundary: false,
    countryCodeMatched: false,
    status: "INSUFFICIENT_DATA",
    evidence: `Ambiguous geographic data: Missing valid coordinates and authoritative German country confirmation. City name alone ("${params.city || "unknown"}") does not prove national membership.`,
    boundaryMethod: "NONE",
    coordinates: null,
  };
}

