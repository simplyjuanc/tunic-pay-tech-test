import type { ResolvedCompany } from "@tunic/models";

const cache = new Map<string, ResolvedCompany>();

export function makeCacheKey(jurisdiction: string, registrationNumber: string): string {
  return `${jurisdiction}:${registrationNumber}`;
}

export function getCachedCompany(key: string): ResolvedCompany | undefined {
  return cache.get(key);
}

export function setCachedCompany(key: string, company: ResolvedCompany): void {
  cache.set(key, company);
}
