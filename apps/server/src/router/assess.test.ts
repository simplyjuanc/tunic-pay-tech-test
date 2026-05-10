import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { Hono } from "hono";
import type { CompanyRiskAssessment, ResolvedCompany } from "@tunic/models";

vi.mock("../services/search/registry.js", () => ({ getStrategy: vi.fn() }));
vi.mock("../services/assessment/run-assessment.js", () => ({ runAssessment: vi.fn() }));
vi.mock("../store/store.js", () => ({
  makeCacheKey: vi.fn().mockReturnValue("gb:12345678"),
  getCachedCompany: vi.fn(),
  setCachedCompany: vi.fn(),
  getCachedAssessment: vi.fn(),
  setCachedAssessment: vi.fn(),
}));

import { getStrategy } from "../services/search/registry.js";
import { runAssessment } from "../services/assessment/run-assessment.js";
import { getCachedAssessment, getCachedCompany } from "../store/store.js";
import { assessRouter } from "./assess.js";

const app = new Hono().route("/", assessRouter);

const mockCompany: ResolvedCompany = {
  company_name: "Acme Ltd",
  registration_number: "12345678",
  jurisdiction: "gb",
};

const mockAssessment: CompanyRiskAssessment = {
  query_id: "test-query-id",
  queried_at: "2026-01-01T00:00:00.000Z",
  profile: {
    company: {
      name: "Acme Ltd",
      registration_number: "12345678",
      jurisdiction: "gb",
      status: "active",
      incorporated_on: "2020-01-01",
      company_type: "ltd",
      registered_address: "1 Example St",
    },
    directors: [],
    recent_filings: [],
    insolvency: null,
    adverse_media: null,
  },
  risk: { level: "low", score: 0, factors: [] },
  meta: {
    completeness_score: 0.8,
    completeness_by_block: {
      company_identity: 1,
      directors: 0,
      filings: 0,
      insolvency: 0,
      adverse_media: 0,
    },
    sources: [
      { name: "companies_house", status: "ok" },
      { name: "insolvency_register", status: "ok" },
      { name: "web_search", status: "ok" },
    ],
  },
};

function makeStrategy(company: ResolvedCompany | null = mockCompany) {
  return {
    sources: [],
    resolveByRegistrationNumber: vi.fn().mockResolvedValue(company),
    searchByName: vi.fn().mockResolvedValue([]),
    normalise: vi.fn(),
  };
}

function parseSSEEvents(text: string): unknown[] {
  return text
    .split(/\r?\n\r?\n/)
    .filter(Boolean)
    .flatMap((chunk) => {
      const dataLine = chunk.split(/\r?\n/).find((l) => l.startsWith("data: "));
      if (!dataLine) return [];
      try {
        return [JSON.parse(dataLine.slice(6))];
      } catch {
        return [];
      }
    });
}

function postAssess(body: unknown) {
  return app.request("/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

const validBody = {
  company_name: "Acme Ltd",
  registration_number: "12345678",
  jurisdiction: "gb",
};

beforeEach(() => {
  vi.mocked(getCachedCompany).mockReturnValue(undefined);
  vi.mocked(getCachedAssessment).mockReturnValue(undefined);
});

afterEach(() => {
  vi.resetAllMocks();
});

describe("POST /assess — error cases", () => {
  it("returns 400 for a malformed request body", async () => {
    vi.mocked(getStrategy).mockReturnValue(makeStrategy());
    const res = await postAssess({ jurisdiction: "gb" }); // missing company_name and registration_number
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body).toHaveProperty("error");
  });

  it("returns 400 for an unsupported jurisdiction", async () => {
    vi.mocked(getStrategy).mockReturnValue(null);
    const res = await postAssess(validBody);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toMatch(/unsupported jurisdiction/i);
  });

  it("returns 404 when the company cannot be resolved", async () => {
    vi.mocked(getStrategy).mockReturnValue(makeStrategy(null));
    const res = await postAssess(validBody);
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error).toMatch(/not found/i);
  });
});

describe("POST /assess — SSE stream (cache miss)", () => {
  it("responds with content-type text/event-stream", async () => {
    vi.mocked(getStrategy).mockReturnValue(makeStrategy());
    vi.mocked(runAssessment).mockResolvedValue(mockAssessment);

    const res = await postAssess(validBody);
    expect(res.headers.get("content-type")).toMatch(/text\/event-stream/);
  });

  it("emits source_complete events then result then done", async () => {
    vi.mocked(getStrategy).mockReturnValue(makeStrategy());
    vi.mocked(runAssessment).mockImplementation(async (_c, _s, _q, onSourceComplete) => {
      await onSourceComplete?.({ type: "source_complete", source: "companies_house", status: "ok" });
      await onSourceComplete?.({ type: "source_complete", source: "insolvency_register", status: "ok" });
      await onSourceComplete?.({ type: "source_complete", source: "web_search", status: "ok" });
      return mockAssessment;
    });

    const res = await postAssess(validBody);
    const events = parseSSEEvents(await res.text());

    expect(events).toHaveLength(5);
    expect(events[0]).toMatchObject({ type: "source_complete", source: "companies_house", status: "ok" });
    expect(events[1]).toMatchObject({ type: "source_complete", source: "insolvency_register", status: "ok" });
    expect(events[2]).toMatchObject({ type: "source_complete", source: "web_search", status: "ok" });
    expect(events[3]).toMatchObject({ type: "result", data: expect.objectContaining({ query_id: "test-query-id" }) });
    expect(events[4]).toEqual({ type: "done" });
  });

  it("includes timeout source_complete events when a source is slow", async () => {
    vi.mocked(getStrategy).mockReturnValue(makeStrategy());
    vi.mocked(runAssessment).mockImplementation(async (_c, _s, _q, onSourceComplete) => {
      await onSourceComplete?.({ type: "source_complete", source: "companies_house", status: "ok" });
      await onSourceComplete?.({ type: "source_complete", source: "insolvency_register", status: "timeout" });
      return mockAssessment;
    });

    const res = await postAssess(validBody);
    const events = parseSSEEvents(await res.text());

    expect(events[1]).toMatchObject({ type: "source_complete", status: "timeout" });
  });
});

describe("POST /assess — SSE stream (cache hit)", () => {
  it("skips source_complete events and emits only result and done", async () => {
    vi.mocked(getStrategy).mockReturnValue(makeStrategy());
    vi.mocked(getCachedAssessment).mockReturnValue(mockAssessment);

    const res = await postAssess(validBody);
    const events = parseSSEEvents(await res.text());

    expect(vi.mocked(runAssessment)).not.toHaveBeenCalled();
    expect(events).toHaveLength(2);
    expect(events[0]).toMatchObject({ type: "result" });
    expect(events[1]).toEqual({ type: "done" });
  });
});

describe("POST /assess — SSE stream (errors)", () => {
  it("emits an error event when runAssessment throws", async () => {
    vi.mocked(getStrategy).mockReturnValue(makeStrategy());
    vi.mocked(runAssessment).mockRejectedValue(new Error("network failure"));

    const res = await postAssess(validBody);
    const events = parseSSEEvents(await res.text());

    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ type: "error", message: expect.stringMatching(/failed/i) });
  });

  it("emits a timeout error event when runAssessment exceeds the deadline", async () => {
    vi.useFakeTimers();
    try {
      vi.mocked(getStrategy).mockReturnValue(makeStrategy());
      vi.mocked(runAssessment).mockImplementation(() => new Promise(() => {})); // never resolves

      const resPromise = postAssess(validBody);
      await vi.advanceTimersByTimeAsync(30_001);
      const res = await resPromise;
      const events = parseSSEEvents(await res.text());

      expect(events).toHaveLength(1);
      expect(events[0]).toMatchObject({ type: "error", message: expect.stringMatching(/timed out/i) });
    } finally {
      vi.useRealTimers();
    }
  });
});
