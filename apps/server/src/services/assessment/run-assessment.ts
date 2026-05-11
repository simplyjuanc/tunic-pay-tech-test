import {
  WebSearchResultSchema,
  type CompanyProfile,
  type CompanyRiskAssessment,
  type DataSource,
  type ResolvedCompany,
  type SourceCompleteEvent,
  type SourceResult,
  type WebSearchResult,
} from "@tunic/models";
import { scoreCompleteness } from "./score-completeness.js";
import { computeRisk } from "./compute-risk.js";
import { structureProfile } from "./enrichment/company-profile.js";
import { structureAdverseMedia } from "./enrichment/adverse-media.js";
import { logger } from "../../utils/logger.js";

export async function runAssessment(
  company: ResolvedCompany,
  sources: DataSource[],
  queryId: string,
  onSourceComplete?: (event: SourceCompleteEvent) => Promise<void>,
): Promise<CompanyRiskAssessment> {
  logger.debug("run-assessment: fetching sources", { queryId, sourceCount: sources.length });
  const sourceResults = await runSources(company, sources, onSourceComplete);
  logger.debug("run-assessment: sources complete", {
    queryId,
    results: sourceResults.map((r) => ({ source: r.source, status: r.status })),
  });

  logger.debug("run-assessment: building profile", { queryId });
  const profile = await buildProfile(company, sources, sourceResults, queryId);
  logger.debug("run-assessment: profile built", { queryId });

  const risk = computeRisk(profile);
  logger.debug("run-assessment: risk computed", { queryId, level: risk.level, score: risk.score });

  return {
    query_id: queryId,
    queried_at: new Date().toISOString(),
    profile,
    risk,
    meta: buildCompletenessReport(profile, sourceResults),
  };
}


async function runSources(
  company: ResolvedCompany,
  sources: DataSource[],
  onSourceComplete?: (event: SourceCompleteEvent) => Promise<void>,
): Promise<SourceResult[]> {
  return Promise.all(
    sources.map(async (source) => {
      let result: SourceResult;
      try {
        result = await Promise.race([source.run(company), resolveSourceTimeout(source)]);
      } catch {
        result = { source: source.name, status: "error" as const, raw: null };
      }
      await onSourceComplete?.({ type: "source_complete", source: source.name, status: result.status });
      return result;
    }),
  );
}


async function buildProfile(
  company: ResolvedCompany,
  sources: DataSource[],
  sourceResults: SourceResult[],
  queryId: string,
): Promise<CompanyRiskAssessment["profile"]> {
  const roleMap = new Map(sources.map((source, index) => [source.role, sourceResults[index]]));
  const profileResult = roleMap.get("company_profile");
  const insolvencyResult = roleMap.get("insolvency");
  const webResult = roleMap.get("web_search");

  logger.debug("run-assessment: structuring company profile", {
    queryId,
    hasProfileRaw: profileResult?.raw != null,
    hasInsolvencyRaw: insolvencyResult?.raw != null,
  });
  const profile = await structureProfile(
    { profile: profileResult?.raw ?? null, insolvency: insolvencyResult?.raw ?? null },
    company,
    queryId,
  );

  return attachAdverseMedia(profile, webResult?.raw, company, queryId);
}

async function attachAdverseMedia(
  profile: CompanyRiskAssessment["profile"],
  webRaw: unknown,
  company: ResolvedCompany,
  queryId: string,
): Promise<CompanyRiskAssessment["profile"]> {
  const parsedWebResults = WebSearchResultSchema.array().safeParse(webRaw);

  if (!parsedWebResults.success) {
    logger.debug("run-assessment: web results failed schema parse, skipping adverse media", { queryId });
    return profile;
  }

  if (parsedWebResults.data.length === 0) {
    logger.debug("run-assessment: no web results, skipping adverse media", { queryId });
    return profile;
  }

  logger.debug("run-assessment: structuring adverse media", { queryId, resultCount: parsedWebResults.data.length });
  try {
    const adverseMedia = await structureAdverseMedia(parsedWebResults.data as WebSearchResult[], company, queryId);
    logger.debug("run-assessment: adverse media structured", { queryId });
    return { ...profile, adverse_media: adverseMedia };
  } catch (err) {
    logger.warn("run-assessment: adverse media structuring failed, continuing without it", { queryId, err: String(err) });
    return { ...profile, adverse_media: null };
  }
}

function buildCompletenessReport(profile: CompanyProfile, sourceResults: SourceResult[]): CompanyRiskAssessment["meta"] {
  const { overall, byBlock } = scoreCompleteness(profile);
  return {
    completeness_score: overall,
    completeness_by_block: byBlock,
    sources: sourceResults.map((result) => ({ name: result.source, status: result.status })),
  };
}

function resolveSourceTimeout(source: DataSource): Promise<SourceResult> {
  return new Promise<SourceResult>((resolve) =>
    setTimeout(() => resolve({ source: source.name, status: "timeout", raw: null }), source.timeoutMs),
  );
}

