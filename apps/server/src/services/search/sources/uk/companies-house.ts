import type { DataSource } from "@tunic/models";
import { STUB_COMPANY_PROFILE, STUB_OFFICERS, STUB_FILINGS } from "./companies-house.mocks.js";


export const companiesHouseSource: DataSource = {
  name: "companies_house",
  role: "company_profile",
  timeoutMs: 8000,
  run: async (_company) => {
    const [profile, officers, filings] = await Promise.all([
      Promise.resolve(STUB_COMPANY_PROFILE),
      Promise.resolve(STUB_OFFICERS),
      Promise.resolve(STUB_FILINGS),
    ]);
    return { source: "companies_house", status: "ok", raw: { profile, officers, filings } };
  },
};
