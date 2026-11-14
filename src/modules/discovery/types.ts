import { z } from "zod";

export const BusinessSearchInputSchema = z.object({
  countryCode: z.string().min(2).max(3),
  countryName: z.string(),
  city: z.string().min(1),
  region: z.string().optional(),
  industryKey: z.string(),
  keywords: z.array(z.string()).default([]),
  languages: z.array(z.string()).default(["en", "fa"]),
  maxResults: z.number().int().min(1).max(200).default(50),
  searchRadiusMeters: z.number().optional(),
});

export type BusinessSearchInput = z.infer<typeof BusinessSearchInputSchema>;

export const ProviderBusinessResultSchema = z.object({
  providerId: z.string(),
  externalId: z.string(),
  name: z.string(),
  category: z.string().optional(),
  countryCode: z.string(),
  countryName: z.string(),
  city: z.string(),
  address: z.string().optional(),
  websiteUrl: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  instagramUrl: z.string().nullable().optional(),
  facebookUrl: z.string().nullable().optional(),
  whatsappPhone: z.string().nullable().optional(),
  latitude: z.number().nullable().optional(),
  longitude: z.number().nullable().optional(),
  sourceUrl: z.string().optional(),
  rating: z.number().nullable().optional(),
  reviewCount: z.number().nullable().optional(),
  retrievedAt: z.date().default(() => new Date()),
  fieldProvenance: z.record(z.string(), z.any()).default({}),
  rawMetadata: z.record(z.string(), z.any()).default({}),
});

export type ProviderBusinessResult = z.infer<typeof ProviderBusinessResultSchema>;

export interface ProviderConnectionResult {
  success: boolean;
  message: string;
  latencyMs?: number;
  details?: Record<string, any>;
}

export interface BusinessDiscoveryProvider {
  id: string;
  displayName: string;
  isConfigured(): boolean;
  search(input: BusinessSearchInput): Promise<ProviderBusinessResult[]>;
  testConnection?(): Promise<ProviderConnectionResult>;
}

