import type { CompanyRiskAssessment, ResolvedCompany } from '@tunic/models';

const companies = new Map<string, ResolvedCompany>();
const assessments = new Map<string, CompanyRiskAssessment>();

export function makeCacheKey(
	jurisdiction: string,
	registrationNumber: string,
): string {
	return `${jurisdiction}:${registrationNumber}`;
}

export function getCachedCompany(key: string): ResolvedCompany | undefined {
	return companies.get(key);
}

export function setCachedCompany(key: string, company: ResolvedCompany): void {
	companies.set(key, company);
}

export function getCachedAssessment(
	key: string,
): CompanyRiskAssessment | undefined {
	return assessments.get(key);
}

export function setCachedAssessment(
	key: string,
	result: CompanyRiskAssessment,
): void {
	assessments.set(key, result);
}
