import { describe, it, expect } from "vitest";
import { ukCompaniesSearchStrategy } from "./uk-strategy.js";

const validProfile = {
  company_name: "TUNIC PAY LTD",
  company_number: "14582362",
  company_status: "active",
  jurisdiction: "england-wales",
  date_of_creation: "2023-01-15",
};

describe("companiesHouseStrategy.normalise", () => {
  it("maps a valid CH profile to ResolvedCompany", () => {
    const result = ukCompaniesSearchStrategy.normalise(validProfile);
    expect(result.company_name).toBe("TUNIC PAY LTD");
    expect(result.registration_number).toBe("14582362");
    expect(result.jurisdiction).toBe("england-wales");
  });

  it("defaults jurisdiction to 'unknown' when missing", () => {
    const { jurisdiction: _omit, ...noJurisdiction } = validProfile;
    const result = ukCompaniesSearchStrategy.normalise(noJurisdiction);
    expect(result.jurisdiction).toBe("unknown");
    expect(() => ukCompaniesSearchStrategy.normalise(noJurisdiction)).not.toThrow();
  });

  it("returns safe fallback for completely invalid input without throwing", () => {
    const result = ukCompaniesSearchStrategy.normalise({});
    expect(result).toEqual({ company_name: "Unknown", registration_number: "", jurisdiction: "unknown" });
  });

  it("returns safe fallback for non-object input without throwing", () => {
    expect(() => ukCompaniesSearchStrategy.normalise(null)).not.toThrow();
    expect(() => ukCompaniesSearchStrategy.normalise("bad input")).not.toThrow();
  });
});

describe("companiesHouseStrategy.searchByName", () => {
  it("returns candidates with correct shape", async () => {
    const candidates = await ukCompaniesSearchStrategy.searchByName("Tunic Pay");
    expect(candidates.length).toBeGreaterThan(0);
    const first = candidates[0];
    expect(first).toHaveProperty("company_name");
    expect(first).toHaveProperty("registration_number");
    expect(first).toHaveProperty("status");
    expect(first).toHaveProperty("incorporated_on");
  });

  it("maps 'active' status correctly", async () => {
    const candidates = await ukCompaniesSearchStrategy.searchByName("Tunic Pay");
    expect(candidates[0].status).toBe("active");
  });
});

describe("companiesHouseStrategy.resolveByRegistrationNumber", () => {
  it("returns a ResolvedCompany for known registration number", async () => {
    const company = await ukCompaniesSearchStrategy.resolveByRegistrationNumber("14582362");
    expect(company).not.toBeNull();
    expect(company?.company_name).toBe("TUNIC PAY LTD");
    expect(company?.registration_number).toBe("14582362");
  });

  it("returns null for unknown registration number (simulates 404)", async () => {
    const company = await ukCompaniesSearchStrategy.resolveByRegistrationNumber("00000000");
    expect(company).toBeNull();
  });
});
