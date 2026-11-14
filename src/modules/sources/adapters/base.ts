import {
  ProviderSearchOptions,
  NormalizedBusinessResult,
  NormalizedProjectResult,
  SourceHealthCheckResult,
} from "../types";

export interface BusinessProviderAdapter {
  id: string;
  displayName: string;
  domain: "business";
  isConfigured(): boolean;
  testConnection(): Promise<SourceHealthCheckResult>;
  search(options: ProviderSearchOptions): Promise<NormalizedBusinessResult[]>;
}

export interface ProjectProviderAdapter {
  id: string;
  displayName: string;
  domain: "project" | "procurement" | "employment";
  isConfigured(): boolean;
  testConnection(): Promise<SourceHealthCheckResult>;
  search(options: ProviderSearchOptions): Promise<NormalizedProjectResult[]>;
}

export type UniversalProviderAdapter = BusinessProviderAdapter | ProjectProviderAdapter;

