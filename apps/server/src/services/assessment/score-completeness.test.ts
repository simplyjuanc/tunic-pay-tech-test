import { describe, it, expect } from "vitest";
import type { CompanyProfile } from "@tunic/models";
import { scoreCompleteness } from "./score-completeness.js";

const baseProfile: CompanyProfile = {
  company: {
    name: "Acme Ltd",
    registration_number: "12345678",
    jurisdiction: "england-wales",
    status: "active",
    incorporated_on: "2020-01-15",
    company_type: "ltd",
    registered_address: "1 Example St, London",
  },
  directors: [{ name: "Jane Smith", role: "Director", appointed_on: null, resigned_on: null, nationality: null }],
  recent_filings: [{ type: "CS01", description: null, date: "2024-01-01", status: "filed" }],
  insolvency: { has_insolvency_history: false, cases: [] },
  adverse_media: {
    mentions: [],
    overall_sentiment: "neutral",
    has_adverse_signals: false,
  },
};

describe("scoreCompleteness", () => {
  it("returns 1.0 overall when all blocks are fully populated", () => {
    const { overall, byBlock } = scoreCompleteness(baseProfile);

    expect(overall).toBe(1);
    expect(byBlock.company_identity).toBe(1);
    expect(byBlock.directors).toBe(1);
    expect(byBlock.filings).toBe(1);
    expect(byBlock.insolvency).toBe(1);
    expect(byBlock.adverse_media).toBe(1);
  });

  it("scores company_identity proportionally based on non-null fields", () => {
    const profile: CompanyProfile = {
      ...baseProfile,
      company: {
        ...baseProfile.company,
        registered_address: null,
        company_type: null,
      },
    };

    const { byBlock } = scoreCompleteness(profile);

    expect(byBlock.company_identity).toBeCloseTo(1 / 3);
  });

  it("scores directors 0 when directors array is empty", () => {
    const { byBlock } = scoreCompleteness({ ...baseProfile, directors: [] });

    expect(byBlock.directors).toBe(0);
  });

  it("scores filings 0 when recent_filings array is empty", () => {
    const { byBlock } = scoreCompleteness({ ...baseProfile, recent_filings: [] });

    expect(byBlock.filings).toBe(0);
  });

  it("scores insolvency 0 when insolvency is null", () => {
    const { byBlock } = scoreCompleteness({ ...baseProfile, insolvency: null });

    expect(byBlock.insolvency).toBe(0);
  });

  it("scores adverse_media 0 when adverse_media is null", () => {
    const { byBlock } = scoreCompleteness({ ...baseProfile, adverse_media: null });

    expect(byBlock.adverse_media).toBe(0);
  });

  it("computes overall as the mean of the five block scores", () => {
    const profile: CompanyProfile = {
      ...baseProfile,
      directors: [],
      recent_filings: [],
      insolvency: null,
      adverse_media: null,
    };
    const { overall, byBlock } = scoreCompleteness(profile);
    const expected = (byBlock.company_identity + 0 + 0 + 0 + 0) / 5;

    expect(overall).toBeCloseTo(expected);
  });
});
