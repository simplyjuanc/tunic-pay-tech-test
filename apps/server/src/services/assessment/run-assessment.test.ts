import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { CompanyProfile, DataSource, ResolvedCompany, RiskAssessment, BlockCompleteness } from "@tunic/models";

vi.mock("../../llm/structurers/company-profile.js", () => ({ structureProfile: vi.fn() }));
vi.mock("../../llm/structurers/adverse-media.js", () => ({ structureAdverseMedia: vi.fn() }));
vi.mock("./score-completeness.js", () => ({ scoreCompleteness: vi.fn() }));
vi.mock("./compute-risk.js", () => ({ computeRisk: vi.fn() }));

import { structureProfile } from "../../llm/structurers/company-profile.js";
import { structureAdverseMedia } from "../../llm/structurers/adverse-media.js";
import { scoreCompleteness } from "./score-completeness.js";
import { computeRisk } from "./compute-risk.js";
import { runAssessment } from "./run-assessment.js";

const structureProfileMock = vi.mocked(structureProfile);
const structureAdverseMediaMock = vi.mocked(structureAdverseMedia);
const scoreCompletenessMock = vi.mocked(scoreCompleteness);
const computeRiskMock = vi.mocked(computeRisk);

const mockCompany: ResolvedCompany = {
  company_name: "Acme Ltd",
  registration_number: "12345678",
  jurisdiction: "england-wales",
};

const mockProfile: CompanyProfile = {
  company: {
    name: "Acme Ltd",
    registration_number: "12345678",
    jurisdiction: "england-wales",
    status: "active",
    incorporated_on: "2020-01-15",
    company_type: "ltd",
    registered_address: "1 Example St, London",
  },
  directors: [],
  recent_filings: [],
  insolvency: { has_insolvency_history: false, cases: [] },
  adverse_media: null,
};

const mockByBlock: BlockCompleteness = {
  company_identity: 1,
  directors: 1,
  filings: 1,
  insolvency: 1,
  adverse_media: 0,
};

const mockRisk: RiskAssessment = { level: "low", score: 5, factors: [] };

const validWebRaw = [{ url: "https://example.com", title: "Title", snippet: "Snippet" }];

function makeSource(role: DataSource["role"], raw: unknown = { ok: true }): DataSource {
  return {
    name: role,
    role,
    timeoutMs: 5000,
    run: vi.fn().mockResolvedValue({ source: role, status: "ok", raw }),
  };
}

beforeEach(() => {
  structureProfileMock.mockResolvedValue({ ...mockProfile });
  scoreCompletenessMock.mockReturnValue({ overall: 0.9, byBlock: mockByBlock });
  computeRiskMock.mockReturnValue(mockRisk);
});

afterEach(() => {
  vi.resetAllMocks();
});

describe("runAssessment", () => {
  it("returns profile, risk, and meta for a full source set", async () => {
    const adverseMedia = { mentions: [], overall_sentiment: "neutral" as const, has_adverse_signals: false };
    structureAdverseMediaMock.mockResolvedValue(adverseMedia);

    const sources = [
      makeSource("company_profile", { profile: {}, officers: [], filings: [] }),
      makeSource("insolvency", { has_insolvency_history: false, cases: [] }),
      makeSource("web_search", validWebRaw),
    ];

    const result = await runAssessment(mockCompany, sources, "q1");

    expect(result.profile.adverse_media).toEqual(adverseMedia);
    expect(result.risk).toEqual(mockRisk);
    expect(result.meta.completeness_score).toBe(0.9);
    expect(result.meta.sources).toEqual([
      { name: "company_profile", status: "ok" },
      { name: "insolvency", status: "ok" },
      { name: "web_search", status: "ok" },
    ]);
  });

  it("routes raw data to structureProfile by role, not source name", async () => {
    const profileRaw = { profile: { company_name: "Acme" }, officers: [], filings: [] };
    const insolvencyRaw = { has_insolvency_history: true, cases: [] };

    await runAssessment(
      mockCompany,
      [makeSource("company_profile", profileRaw), makeSource("insolvency", insolvencyRaw)],
      "q1",
    );

    expect(structureProfileMock).toHaveBeenCalledWith(
      { profile: profileRaw, insolvency: insolvencyRaw },
      mockCompany,
      "q1",
    );
  });

  it("skips structureAdverseMedia when no web_search source is present", async () => {
    await runAssessment(mockCompany, [makeSource("company_profile"), makeSource("insolvency")], "q1");

    expect(structureAdverseMediaMock).not.toHaveBeenCalled();
  });

  it("skips structureAdverseMedia when web_search raw fails schema validation", async () => {
    await runAssessment(
      mockCompany,
      [makeSource("web_search", "not-a-valid-web-result")],
      "q1",
    );

    expect(structureAdverseMediaMock).not.toHaveBeenCalled();
  });

  it("leaves adverse_media null when structureAdverseMedia throws", async () => {
    structureAdverseMediaMock.mockRejectedValue(new Error("LLM failure"));

    const result = await runAssessment(
      mockCompany,
      [makeSource("web_search", validWebRaw)],
      "q1",
    );

    expect(result.profile.adverse_media).toBeNull();
  });

  it("records error status when source.run() rejects", async () => {
    const sources: DataSource[] = [{
      name: "company_profile",
      role: "company_profile",
      timeoutMs: 5000,
      run: vi.fn().mockRejectedValue(new Error("network error")),
    }];

    const result = await runAssessment(mockCompany, sources, "q1");

    expect(result.meta.sources[0]).toEqual({ name: "company_profile", status: "error" });
  });

  it("records timeout status when source exceeds timeoutMs", async () => {
    vi.useFakeTimers();

    const sources: DataSource[] = [{
      name: "company_profile",
      role: "company_profile",
      timeoutMs: 1000,
      run: () => new Promise(() => {}),
    }];

    const promise = runAssessment(mockCompany, sources, "q1");
    vi.advanceTimersByTime(1001);
    const result = await promise;

    expect(result.meta.sources[0]).toEqual({ name: "company_profile", status: "timeout" });
    vi.useRealTimers();
  });
});
