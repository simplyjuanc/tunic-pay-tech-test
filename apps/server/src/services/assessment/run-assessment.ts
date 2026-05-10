import {
  WebSearchResultSchema,
  type CompanyRiskAssessment,
  type DataSource,
  type ResolvedCompany,
  type SourceResult,
  type WebSearchResult,
} from "@tunic/models";
import { scoreCompleteness } from "./score-completeness.js";
import { computeRisk } from "./compute-risk.js";
import { structureProfile } from "./enrichment/company-profile.js";
import { structureAdverseMedia } from "./enrichment/adverse-media.js";

export async function runAssessment(
  company: ResolvedCompany,
  sources: DataSource[],
  queryId: string,
): Promise<CompanyRiskAssessment> {
  const sourceResults = await runSources(company, sources);

  const roleMap = new Map(sources.map((src, i) => [src.role, sourceResults[i]]));
  const profileResult = roleMap.get("company_profile");
  const insolvencyResult = roleMap.get("insolvency");
  const webResult = roleMap.get("web_search");

  const profile = await structureProfile(
    { profile: profileResult?.raw ?? null, insolvency: insolvencyResult?.raw ?? null },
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
      profile.adverse_media = null;
    }
  }

  const { overall, byBlock } = scoreCompleteness(profile);
  const risk = computeRisk(profile);

  return {
    query_id: queryId,
    queried_at: new Date().toISOString(),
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
      resolveSourceTimeout(source),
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


function resolveSourceTimeout(source: DataSource): Promise<SourceResult> {
  return new Promise<SourceResult>((resolve) => setTimeout(
    () => resolve({ source: source.name, status: "timeout", raw: null }),
    source.timeoutMs
  )
  );
}

