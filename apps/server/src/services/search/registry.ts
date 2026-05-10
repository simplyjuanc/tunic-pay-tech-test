import type { JurisdictionStrategy } from "@tunic/models";
import { ukSearchStrategy } from "./strategies/uk-strategy.js";

const REGISTRY: Record<string, JurisdictionStrategy> = {
  "england-wales": ukSearchStrategy,
  "scotland": ukSearchStrategy,
  "northern-ireland": ukSearchStrategy,
  "gb": ukSearchStrategy,
};

export function getStrategy(jurisdiction: string): JurisdictionStrategy | null {
  return REGISTRY[jurisdiction.toLowerCase()] ?? null;
}
