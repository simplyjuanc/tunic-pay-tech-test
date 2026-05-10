import type { JurisdictionStrategy, CompanyCandidate } from "@tunic/models";
import { KNOWN_STATUSES, type CHSearchItem, STUB_SEARCH_RESPONSE, CHSearchItemSchema, STUB_COMPANY_PROFILE, CHCompanyProfileSchema } from "../sources/companies-house.mocks.js";

function mapStatus(s: string): CompanyCandidate["status"] {
  return KNOWN_STATUSES.includes(s as (typeof KNOWN_STATUSES)[number])
    ? (s as CompanyCandidate["status"])
    : "unknown";
}

function mapSearchItem(item: CHSearchItem): CompanyCandidate {
  return {
    company_name: item.title,
    registration_number: item.company_number,
    status: mapStatus(item.company_status),
    incorporated_on: item.date_of_creation ?? null,
  };
}

export const ukCompaniesSearchStrategy: JurisdictionStrategy = {
  async searchByName(_name) {
    return STUB_SEARCH_RESPONSE.items
      .map((raw) => CHSearchItemSchema.safeParse(raw))
      .filter((r) => r.success)
      .map((r) => mapSearchItem(r.data));
  },

  async resolveByRegistrationNumber(n) {
    if (n !== "14582362") return null; // Only stubbed company resolves to a profile
    return ukCompaniesSearchStrategy.normalise(STUB_COMPANY_PROFILE);
  },

  normalise(raw) {
    const result = CHCompanyProfileSchema.safeParse(raw);
    if (!result.success) {
      return { company_name: "Unknown", registration_number: "", jurisdiction: "unknown" };
    }
    return {
      company_name: result.data.company_name,
      registration_number: result.data.company_number,
      jurisdiction: result.data.jurisdiction ?? "unknown",
    };
  },
};

