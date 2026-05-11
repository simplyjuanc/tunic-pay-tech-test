import type { DataSource } from '@tunic/models';
import {
	STUB_COMPANY_PROFILES,
	STUB_COMPANY_PROFILE,
	STUB_OFFICERS,
	STUB_FILINGS,
} from './companies-house.mocks.js';

export const companiesHouseSource: DataSource = {
	name: 'companies_house',
	role: 'company_profile',
	timeoutMs: 8000,
	run: async (company) => {
		const profile =
			STUB_COMPANY_PROFILES[company.registration_number] ??
			STUB_COMPANY_PROFILE;
		const [officers, filings] = await Promise.all([
			Promise.resolve(STUB_OFFICERS),
			Promise.resolve(STUB_FILINGS),
		]);
		return {
			source: 'companies_house',
			status: 'ok',
			raw: { profile, officers, filings },
		};
	},
};
