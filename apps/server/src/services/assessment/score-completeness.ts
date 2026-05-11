import type { BlockCompleteness, CompanyProfile } from '@tunic/models';

// Ruleset for scoring completeness of a company profile based on presence of key data points.
// Each block is scored as 0 or 1, and the overall score is the average of the blocks.
export function scoreCompleteness(profile: CompanyProfile): {
	overall: number;
	byBlock: BlockCompleteness;
} {
	const c = profile.company;
	const company_identity =
		[c.registered_address, c.incorporated_on, c.company_type].filter(Boolean)
			.length / 3;

	const directors = profile.directors.length > 0 ? 1 : 0;
	const filings = profile.recent_filings.length > 0 ? 1 : 0;
	const insolvency = profile.insolvency !== null ? 1 : 0;
	const adverse_media = profile.adverse_media !== null ? 1 : 0;

	const byBlock: BlockCompleteness = {
		company_identity,
		directors,
		filings,
		insolvency,
		adverse_media,
	};
	const overall =
		(company_identity + directors + filings + insolvency + adverse_media) / 5;

	return { overall, byBlock };
}
