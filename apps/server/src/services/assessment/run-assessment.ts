import {
  WebSearchResultSchema,
  type BlockCompleteness,
  type CompanyProfile,
  type DataSource,
  type ResolvedCompany,
  type RiskAssessment,
  type SourceResult,
  type WebSearchResult,
} from "@tunic/models";
import { scoreCompleteness } from "./score-completeness.js";
import { computeRisk } from "./compute-risk.js";
import { structureProfile } from "../../llm/structurers/company-profile.js";
import { structureAdverseMedia } from "../../llm/structurers/adverse-media.js";

export type AssessmentResult = {
  profile: CompanyProfile;
  risk: RiskAssessment;
  meta: {
    completeness_score: number;
    completeness_by_block: BlockCompleteness;
    sources: Array<{ name: string; status: SourceResult["status"] }>;
  };
};

export async function runAssessment(
  company: ResolvedCompany,
  sources: DataSource[],
  queryId: string,
): Promise<AssessmentResult> {
  const sourceResults = await runSources(company, sources);

  const chResult = sourceResults.find((r) => r.source === "companies_house");
  const insolvencyResult = sourceResults.find((r) => r.source === "insolvency_register");
  const webResult = sourceResults.find((r) => r.source === "web_search");

  const profile = await structureProfile(
    { ch: chResult?.raw ?? null, insolvency: insolvencyResult?.raw ?? null },
    company,
    queryId,
  );

  const parsedWebResults = WebSearchResultSchema.array().safeParse(webResult?.raw);
  if (parsedWebResults.success && parsedWebResults.data.length > 0) {
    try {
      profile.adverse_media = await structureAdverseMedia(
        parsedWebResults.data as WebSearchResult[],
        company,
        queryId,
      );
    } catch {
      // adverse_media stays null; source status already reflects the outcome
    }
  }

  const { overall, byBlock } = scoreCompleteness(profile);
  const risk = computeRisk(profile);

  return {
    profile,
    risk,
    meta: {
      completeness_score: overall,
      completeness_by_block: byBlock,
      sources: sourceResults.map((r) => ({ name: r.source, status: r.status })),
    },
  };
}

async function runSources(
  company: ResolvedCompany,
  sources: DataSource[],
): Promise<SourceResult[]> {
  const sourcePromises = sources.map((source) =>
    Promise.race([
      source.run(company),
      new Promise<SourceResult>((resolve) =>
        setTimeout(
          () => resolve({ source: source.name, status: "timeout", raw: null }),
          source.timeoutMs,
        ),
      ),
    ]),
  );

  const settled = await Promise.allSettled(sourcePromises);

  return settled.map((result, i) => {
    if (result.status === "fulfilled") {
      return result.value;
    }
    return { source: sources[i].name, status: "error" as const, raw: null };
  });
}
