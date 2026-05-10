import { describe, it, expect } from "vitest";
import type { CompanyProfile } from "@tunic/models";
import { computeRisk } from "./compute-risk.js";

const cleanProfile: CompanyProfile = {
  company: {
    name: "Clean Co",
    registration_number: "12345678",
    jurisdiction: "england-wales",
    status: "active",
    incorporated_on: "2020-01-01",
    company_type: "ltd",
    registered_address: "1 Safe St, London",
  },
  directors: [{ name: "Jane Smith", role: "Director", appointed_on: null, resigned_on: null, nationality: null }],
  recent_filings: [{ type: "CS01", description: null, date: "2024-01-01", status: "filed" }],
  insolvency: { has_insolvency_history: false, cases: [] },
  adverse_media: { mentions: [], overall_sentiment: "neutral", has_adverse_signals: false },
};

describe("computeRisk", () => {
  it("returns low risk with no factors for a clean profile", () => {
    const { level, score, factors } = computeRisk(cleanProfile);

    expect(level).toBe("low");
    expect(score).toBe(0);
    expect(factors).toHaveLength(0);
  });

  it("flags insolvency_history as high severity", () => {
    const profile: CompanyProfile = {
      ...cleanProfile,
      insolvency: {
        has_insolvency_history: true,
        cases: [{ type: "creditors-voluntary-liquidation", date: "2022-01-01", practitioners: [] }],
      },
    };
    const { level, score, factors } = computeRisk(profile);

    expect(factors.some((f) => f.id === "insolvency_history")).toBe(true);
    expect(factors.find((f) => f.id === "insolvency_history")?.severity).toBe("high");
    // 30 pts from one high factor → medium (threshold for high is 60)
    expect(score).toBe(30);
    expect(level).toBe("medium");
  });

  it("flags company_dissolved when status is dissolved", () => {
    const profile: CompanyProfile = {
      ...cleanProfile,
      company: { ...cleanProfile.company, status: "dissolved" },
    };
    const { factors } = computeRisk(profile);

    expect(factors.some((f) => f.id === "company_dissolved")).toBe(true);
  });

  it("flags company_dissolved when status is liquidation", () => {
    const profile: CompanyProfile = {
      ...cleanProfile,
      company: { ...cleanProfile.company, status: "liquidation" },
    };
    const { factors } = computeRisk(profile);

    expect(factors.some((f) => f.id === "company_dissolved")).toBe(true);
  });

  it("flags adverse_signals when has_adverse_signals is true", () => {
    const profile: CompanyProfile = {
      ...cleanProfile,
      adverse_media: { mentions: [], overall_sentiment: "neutral", has_adverse_signals: true },
    };
    const { factors } = computeRisk(profile);

    expect(factors.some((f) => f.id === "adverse_signals")).toBe(true);
  });

  it("flags fraud_or_scam_flag when a mention has fraud flag", () => {
    const profile: CompanyProfile = {
      ...cleanProfile,
      adverse_media: {
        has_adverse_signals: true,
        overall_sentiment: "negative",
        mentions: [
          {
            url: "https://example.com",
            headline: "Fraud case",
            summary: "Allegedly committed fraud",
            flags: ["fraud"],
            sentiment: "negative",
          },
        ],
      },
    };
    const { factors } = computeRisk(profile);

    expect(factors.some((f) => f.id === "fraud_or_scam_flag")).toBe(true);
  });

  it("flags negative_sentiment when overall_sentiment is negative", () => {
    const profile: CompanyProfile = {
      ...cleanProfile,
      adverse_media: { mentions: [], overall_sentiment: "negative", has_adverse_signals: false },
    };
    const { factors } = computeRisk(profile);

    expect(factors.some((f) => f.id === "negative_sentiment")).toBe(true);
    expect(factors.find((f) => f.id === "negative_sentiment")?.severity).toBe("medium");
  });

  it("flags overdue_filings when any filing status is overdue", () => {
    const profile: CompanyProfile = {
      ...cleanProfile,
      recent_filings: [{ type: "CS01", description: null, date: "2023-01-01", status: "overdue" }],
    };
    const { factors } = computeRisk(profile);

    expect(factors.some((f) => f.id === "overdue_filings")).toBe(true);
    expect(factors.find((f) => f.id === "overdue_filings")?.severity).toBe("medium");
  });

  it("flags no_directors when directors array is empty", () => {
    const profile: CompanyProfile = { ...cleanProfile, directors: [] };
    const { factors } = computeRisk(profile);

    expect(factors.some((f) => f.id === "no_directors")).toBe(true);
    expect(factors.find((f) => f.id === "no_directors")?.severity).toBe("low");
  });

  it("clamps score at 100 when many high-severity factors are present", () => {
    const profile: CompanyProfile = {
      ...cleanProfile,
      company: { ...cleanProfile.company, status: "dissolved" },
      insolvency: { has_insolvency_history: true, cases: [] },
      adverse_media: {
        has_adverse_signals: true,
        overall_sentiment: "negative",
        mentions: [
          {
            url: "https://example.com",
            headline: "Fraud",
            summary: "Fraud",
            flags: ["fraud", "scam_report"],
            sentiment: "negative",
          },
        ],
      },
      directors: [],
      recent_filings: [{ type: "CS01", description: null, date: "2023-01-01", status: "overdue" }],
    };
    const { score, level } = computeRisk(profile);

    expect(score).toBeLessThanOrEqual(100);
    expect(level).toBe("high");
  });

  it("returns medium level when score is between 30 and 59", () => {
    const profile: CompanyProfile = {
      ...cleanProfile,
      recent_filings: [{ type: "CS01", description: null, date: "2023-01-01", status: "overdue" }],
      adverse_media: { mentions: [], overall_sentiment: "negative", has_adverse_signals: false },
    };
    const { level, score } = computeRisk(profile);

    expect(score).toBe(30);
    expect(level).toBe("medium");
  });
});
