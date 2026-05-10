import type { AssessmentResult } from "./run-assessment.js";

const cache = new Map<string, AssessmentResult>();

export function getCachedAssessment(key: string): AssessmentResult | undefined {
  return cache.get(key);
}

export function setCachedAssessment(key: string, result: AssessmentResult): void {
  cache.set(key, result);
}
