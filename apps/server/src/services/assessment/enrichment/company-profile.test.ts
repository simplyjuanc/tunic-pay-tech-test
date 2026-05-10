import { describe, it, expect, vi, beforeEach } from "vitest";
import type { CompanyProfile, ResolvedCompany } from "@tunic/models";

vi.mock("../../../llm/client.js", () => ({ callLLM: vi.fn(), MODEL: "google/gemini-flash-2.0" }));
vi.mock("../assessment-log.js", () => ({ logLLMCall: vi.fn() }));

import { structureProfile } from "./company-profile.js";
import { callLLM } from "../../../llm/client.js";

const mockCompany: ResolvedCompany = {
  company_name: "Acme Ltd",
  registration_number: "12345678",
  jurisdiction: "england-wales",
};

const validProfile: CompanyProfile = {
  company: {
    name: "Acme Ltd",
    registration_number: "12345678",
    jurisdiction: "england-wales",
    status: "active",
    incorporated_on: "2020-01-15",
    company_type: "ltd",
    registered_address: "1 Example Street, London, EC1A 1BB",
  },
  directors: [
    {
      name: "Jane Smith",
      role: "Director",
      appointed_on: "2020-01-15",
      resigned_on: null,
      nationality: "British",
    },
  ],
  recent_filings: [
    {
      type: "CS01",
      description: "Confirmation statement",
      date: "2024-01-15",
      status: "filed",
    },
  ],
  insolvency: { has_insolvency_history: false, cases: [] },
  adverse_media: null,
};

const callLLMMock = vi.mocked(callLLM);

beforeEach(() => {
  callLLMMock.mockReset();
});

describe("structureProfile", () => {
  it("resolves with valid profile on first attempt", async () => {
    callLLMMock.mockResolvedValueOnce({ data: validProfile, completionTokens: 100 });

    const result = await structureProfile({ profile: {}, insolvency: {} }, mockCompany, "qid-1");

    expect(result).toEqual(validProfile);
    expect(callLLMMock).toHaveBeenCalledTimes(1);
  });

  it("retries once on invalid response and resolves on second attempt", async () => {
    // First call: missing required fields
    callLLMMock.mockResolvedValueOnce({ data: { company: {} }, completionTokens: 80 });
    // Second call: valid profile
    callLLMMock.mockResolvedValueOnce({ data: validProfile, completionTokens: 110 });

    const result = await structureProfile({ profile: {}, insolvency: {} }, mockCompany, "qid-2");

    expect(result).toEqual(validProfile);
    expect(callLLMMock).toHaveBeenCalledTimes(2);
  });

  it("throws after two failed attempts and never returns a malformed object", async () => {
    callLLMMock.mockResolvedValue({ data: { company: {} }, completionTokens: 70 });

    await expect(
      structureProfile({ profile: {}, insolvency: {} }, mockCompany, "qid-3")
    ).rejects.toThrow("LLM structuring failed after retry");

    expect(callLLMMock).toHaveBeenCalledTimes(2);
  });
});
