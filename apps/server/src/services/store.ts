import type { ResolvedCompany } from "@tunic/models";
import type { AssessmentResult } from "./assessment/run-assessment.js";

const companies = new Map<string, ResolvedCompany>();
const assessments = new Map<string, AssessmentResult>();

export function makeCacheKey(jurisdiction: string, registrationNumber: string): string {
  return `${jurisdiction}:${registrationNumber}`;
}

export function getCachedCompany(key: string): ResolvedCompany | undefined {
  return companies.get(key);
}

export function setCachedCompany(key: string, company: ResolvedCompany): void {
  companies.set(key, company);
}

export function getCachedAssessment(key: string): AssessmentResult | undefined {
  return assessments.get(key);
}

export function setCachedAssessment(key: string, result: AssessmentResult): void {
  assessments.set(key, result);
}
