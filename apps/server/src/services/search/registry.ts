import type { JurisdictionStrategy } from "@tunic/models";
import { ukCompaniesSearchStrategy } from "./strategies/uk-strategy.js";

const REGISTRY: Record<string, JurisdictionStrategy> = {
  "england-wales": ukCompaniesSearchStrategy,
  "scotland": ukCompaniesSearchStrategy,
  "northern-ireland": ukCompaniesSearchStrategy,
  "gb": ukCompaniesSearchStrategy,
};

export function getStrategy(jurisdiction: string): JurisdictionStrategy | null {
  return REGISTRY[jurisdiction.toLowerCase()] ?? null;
}
