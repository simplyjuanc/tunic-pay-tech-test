import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { fromPartial } from "@total-typescript/shoehorn";
import type { CompanyProfile, DataSource, ResolvedCompany, RiskAssessment, BlockCompleteness, SourceCompleteEvent } from "@tunic/models";

vi.mock("./enrichment/adverse-media.js", () => ({ structureAdverseMedia: vi.fn() }));
vi.mock("./enrichment/company-profile.js", () => ({ structureProfile: vi.fn() }));
vi.mock("./score-completeness.js", () => ({ scoreCompleteness: vi.fn() }));
vi.mock("./compute-risk.js", () => ({ computeRisk: vi.fn() }));

import { structureProfile } from "./enrichment/company-profile.js";
import { structureAdverseMedia } from "./enrichment/adverse-media.js";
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

const mockProfile = fromPartial<CompanyProfile>({ adverse_media: null });

const mockByBlock: BlockCompleteness = {
  company_identity: 1,
  directors: 1,
  filings: 1,
  insolvency: 1,
  adverse_media: 0,
};

const mockRisk: RiskAssessment = { level: "low", score: 5, factors: [] };

const validWebRaw = [{ url: "https://example.com", title: "Title", snippet: "Snippet" }];

function makeSource(role: DataSource["role"], raw: unknown = { ok: true }) {
  return fromPartial<DataSource>({
    name: role,
    role,
    timeoutMs: 5000,
    run: vi.fn().mockResolvedValue({ source: role, status: "ok", raw }),
  });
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

  it("propagates when structureProfile throws (e.g. ResponseValidationError from LLM SDK)", async () => {
    const sdkError = new Error("ResponseValidationError: Response validation failed");
    structureProfileMock.mockRejectedValue(sdkError);

    await expect(
      runAssessment(mockCompany, [makeSource("company_profile")], "q1"),
    ).rejects.toThrow("ResponseValidationError");
  });

  it("records error status when source.run() rejects", async () => {
    const sources = [fromPartial<DataSource>({
      name: "company_profile",
      role: "company_profile",
      timeoutMs: 5000,
      run: vi.fn().mockRejectedValue(new Error("network error")),
    })];

    const result = await runAssessment(mockCompany, sources, "q1");

    expect(result.meta.sources[0]).toEqual({ name: "company_profile", status: "error" });
  });

  it("records timeout status when source exceeds timeoutMs", async () => {
    vi.useFakeTimers();

    const sources = [fromPartial<DataSource>({
      name: "company_profile",
      role: "company_profile",
      timeoutMs: 1000,
      run: () => new Promise(() => {}),
    })];

    const promise = runAssessment(mockCompany, sources, "q1");
    vi.advanceTimersByTime(1001);
    const result = await promise;

    expect(result.meta.sources[0]).toEqual({ name: "company_profile", status: "timeout" });
    vi.useRealTimers();
  });
});

describe("onSourceComplete callback", () => {
  it("is called once per source with type source_complete and correct status", async () => {
    const events: SourceCompleteEvent[] = [];
    const onSourceComplete = vi.fn(async (e: SourceCompleteEvent) => { events.push(e); });

    const sources = [
      makeSource("company_profile"),
      makeSource("insolvency"),
      makeSource("web_search", []),
    ];

    await runAssessment(mockCompany, sources, "q1", onSourceComplete);

    expect(onSourceComplete).toHaveBeenCalledTimes(3);
    expect(events.every((e) => e.type === "source_complete")).toBe(true);
    expect(events.map((e) => e.source)).toEqual(
      expect.arrayContaining(["company_profile", "insolvency", "web_search"]),
    );
    expect(events.every((e) => e.status === "ok")).toBe(true);
  });

  it("fires with error status when source.run() rejects", async () => {
    const events: SourceCompleteEvent[] = [];
    const onSourceComplete = vi.fn(async (e: SourceCompleteEvent) => { events.push(e); });

    const sources = [fromPartial<DataSource>({
      name: "company_profile",
      role: "company_profile",
      timeoutMs: 5000,
      run: vi.fn().mockRejectedValue(new Error("network error")),
    })];

    await runAssessment(mockCompany, sources, "q1", onSourceComplete);

    expect(events[0]).toMatchObject({ type: "source_complete", source: "company_profile", status: "error" });
  });

  it("fires with timeout status when source exceeds timeoutMs", async () => {
    vi.useFakeTimers();
    const events: SourceCompleteEvent[] = [];
    const onSourceComplete = vi.fn(async (e: SourceCompleteEvent) => { events.push(e); });

    const sources = [fromPartial<DataSource>({
      name: "company_profile",
      role: "company_profile",
      timeoutMs: 1000,
      run: () => new Promise(() => {}),
    })];

    const promise = runAssessment(mockCompany, sources, "q1", onSourceComplete);
    vi.advanceTimersByTime(1001);
    await promise;

    expect(events[0]).toMatchObject({ type: "source_complete", source: "company_profile", status: "timeout" });
    vi.useRealTimers();
  });

  it("is optional — omitting it does not throw", async () => {
    const sources = [makeSource("company_profile")];
    await expect(runAssessment(mockCompany, sources, "q1")).resolves.not.toThrow();
  });
});
