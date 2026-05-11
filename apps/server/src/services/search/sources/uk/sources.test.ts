import { describe, it, expect } from "vitest";
import { fromPartial } from "@total-typescript/shoehorn";
import { SourceResultSchema, WebSearchResultSchema, type ResolvedCompany, type DataSource } from "@tunic/models";
import { companiesHouseSource } from "./companies-house.js";
import { insolvencySource } from "./insolvency.js";
import { webSearchSource } from "./web-search.js";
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

  it("returns populated insolvency case for TECH INNOVATIONS PLC (16789012)", async () => {
    const result = await insolvencySource.run({ ...mockCompany, registration_number: "16789012" });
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

  it("returns an array of raw WebSearchResults without LLM processing", async () => {
    const result = await webSearchSource.run(mockCompany);
    const parsed = WebSearchResultSchema.array().safeParse(result.raw);
    expect(parsed.success).toBe(true);
    expect(parsed.data?.length).toBeGreaterThan(0);
    expect(parsed.data?.[0]).toHaveProperty("url");
    expect(parsed.data?.[0]).toHaveProperty("title");
    expect(parsed.data?.[0]).toHaveProperty("snippet");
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
    const slowSource = fromPartial<DataSource>({
      name: "slow",
      role: "company_profile",
      timeoutMs: 100,
      run: () => new Promise((resolve) => setTimeout(resolve, 2000)),
    });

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

