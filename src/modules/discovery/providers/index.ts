import { BusinessDiscoveryProvider } from "../types";
import { FixtureDiscoveryProvider } from "./fixture.provider";
import { OverpassDiscoveryProvider } from "./overpass.provider";

export const providerRegistry: Record<string, BusinessDiscoveryProvider> = {
  fixture: new FixtureDiscoveryProvider(),
  overpass: new OverpassDiscoveryProvider(),
};

export function getProvider(id: string): BusinessDiscoveryProvider | null {
  return providerRegistry[id] || null;
}

export function listProviders(): BusinessDiscoveryProvider[] {
  return Object.values(providerRegistry);
}

