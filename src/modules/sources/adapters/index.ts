import { BusinessProviderAdapter, ProjectProviderAdapter, UniversalProviderAdapter } from "./base";
import { OsmBusinessAdapter } from "./osm-business.adapter";
import { WikidataBusinessAdapter } from "./wikidata-business.adapter";
import { SecEdgarBusinessAdapter } from "./sec-edgar.adapter";
import { TedProcurementAdapter } from "./ted-procurement.adapter";
import { RemotiveProjectsAdapter } from "./remotive-projects.adapter";
import { ArbeitnowProjectsAdapter } from "./arbeitnow-projects.adapter";
import { BusinessFixtureAdapter } from "./business-fixture.adapter";
import { ProjectFixtureAdapter } from "./project-fixture.adapter";

export const businessAdapters: Record<string, BusinessProviderAdapter> = {
  "BIZ-F01": new OsmBusinessAdapter(),
  "BIZ-F02": new WikidataBusinessAdapter(),
  "BIZ-F04": new SecEdgarBusinessAdapter(),
  "FIXTURE-BIZ": new BusinessFixtureAdapter(),
};

export const projectAdapters: Record<string, ProjectProviderAdapter> = {
  "PRJ-F02": new TedProcurementAdapter(),
  "PRJ-F04": new RemotiveProjectsAdapter(),
  "PRJ-F05": new ArbeitnowProjectsAdapter(),
  "FIXTURE-PRJ": new ProjectFixtureAdapter(),
};

export function getProviderAdapter(sourceId: string): UniversalProviderAdapter | null {
  return businessAdapters[sourceId] || projectAdapters[sourceId] || null;
}

export function listBusinessAdapters(): BusinessProviderAdapter[] {
  return Object.values(businessAdapters);
}

export function listProjectAdapters(): ProjectProviderAdapter[] {
  return Object.values(projectAdapters);
}

