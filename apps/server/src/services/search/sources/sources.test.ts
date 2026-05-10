import { describe, it, expect, vi } from "vitest";
import { SourceResultSchema, type ResolvedCompany, type DataSource } from "@tunic/models";

vi.mock("../../../llm/structurers/adverse-media.js", () => ({
  structureAdverseMedia: vi.fn().mockResolvedValue({
    mentions: [],
    overall_sentiment: "neutral",
    has_adverse_signals: false,
  }),
}));
import { companiesHouseSource } from "./companies-house.js";
import { insolvencySource } from "./insolvency.js";
import { webSearchSource } from "./webSearch.js";
import { allSources } from "./index.js";

const mockCompany: ResolvedCompany = {
  company_name: "TUNIC PAY LTD",
  registration_number: "14582362",
  jurisdiction: "england-wales",
};

describe("companiesHouseSource", () => {
  it("returns a valid SourceResult", async () => {
    const result = await companiesHouseSource.run(mockCompany);
    expect(SourceResultSchema.safeParse(result).success).toBe(true);
    expect(result.status).toBe("ok");
  });

  it("returns profile, officers, and filings in raw", async () => {
    const result = await companiesHouseSource.run(mockCompany);
    expect(result.raw).toHaveProperty("profile");
    expect(result.raw).toHaveProperty("officers");
    expect(result.raw).toHaveProperty("filings");
  });
});

describe("insolvencySource", () => {
  it("returns a valid SourceResult", async () => {
    const result = await insolvencySource.run(mockCompany);
    expect(SourceResultSchema.safeParse(result).success).toBe(true);
    expect(result.status).toBe("ok");
  });

  it("returns no insolvency history for a normal company", async () => {
    const result = await insolvencySource.run(mockCompany);
    const raw = result.raw as { has_insolvency_history: boolean; cases: unknown[] };
    expect(raw.has_insolvency_history).toBe(false);
    expect(raw.cases).toHaveLength(0);
  });

  it("returns populated insolvency case for registration number '99999999'", async () => {
    const result = await insolvencySource.run({ ...mockCompany, registration_number: "99999999" });
    const raw = result.raw as { has_insolvency_history: boolean; cases: unknown[] };
    expect(raw.has_insolvency_history).toBe(true);
    expect(raw.cases).toHaveLength(1);
  });
});

describe("webSearchSource", () => {
  it("returns a valid SourceResult", async () => {
    const result = await webSearchSource.run(mockCompany);
    expect(SourceResultSchema.safeParse(result).success).toBe(true);
    expect(result.status).toBe("ok");
  });

  it("returns neutral adverse media stub", async () => {
    const result = await webSearchSource.run(mockCompany);
    const raw = result.raw as { overall_sentiment: string; has_adverse_signals: boolean };
    expect(raw.overall_sentiment).toBe("neutral");
    expect(raw.has_adverse_signals).toBe(false);
  });
});

describe("allSources", () => {
  it("contains all three sources", () => {
    expect(allSources).toHaveLength(3);
    const names = allSources.map((s) => s.name);
    expect(names).toContain("companies_house");
    expect(names).toContain("insolvency_register");
    expect(names).toContain("web_search");
  });
});

describe("timeout helper", () => {
  it("wins the race against a slow source and returns timeout status", async () => {
    const slowSource: DataSource = {
      name: "slow",
      timeoutMs: 100,
      run: () => new Promise((resolve) => setTimeout(resolve, 2000)) as never,
    };

    const result = await Promise.race([
      slowSource.run(mockCompany),
      timeout(slowSource.timeoutMs),
    ]);

    expect(result.status).toBe("timeout");
  });
});

function timeout(timeoutMs: number): Promise<{ status: string }> {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({ status: "timeout" });
    }, timeoutMs);
  });
}

