import { createRoute, OpenAPIHono, type RouteHandler } from "@hono/zod-openapi";
import {
  CompanyAssessRequestSchema,
  CompanyRiskAssessmentSchema,
  WebSearchResultSchema,
  type CompanyAssessRequest,
  type WebSearchResult,
} from "@tunic/models";
import { z } from "zod";
import * as HttpStatusCodes from "stoker/http-status-codes";
import { structureProfile } from "../llm/structurers/company-profile.js";
import { structureAdverseMedia } from "../llm/structurers/adverse-media.js";
import { getStrategy } from "../services/search/registry.js";
import { runSources } from "../services/assessment/run-sources.js";
import { scoreCompleteness } from "../services/assessment/score-completeness.js";
import { computeRisk } from "../services/assessment/compute-risk.js";
import { toJsonBody } from "../utils/json-utils.js";

const assessRoute = createRoute({
  tags: ["Assess"],
  path: "/",
  method: "post",
  request: {
    body: {
      content: { "application/json": { schema: CompanyAssessRequestSchema } },
    },
  },
  responses: {
    [HttpStatusCodes.OK]: toJsonBody(CompanyRiskAssessmentSchema, "Full company risk assessment"),
    [HttpStatusCodes.BAD_REQUEST]: toJsonBody(
      z.object({ error: z.string() }),
      "Unsupported jurisdiction",
    ),
    [HttpStatusCodes.NOT_FOUND]: toJsonBody(
      z.object({ error: z.string() }),
      "Company not found",
    ),
  },
});

const assessHandler: RouteHandler<typeof assessRoute> = async (c) => {
  const body = c.req.valid("json") satisfies CompanyAssessRequest;

  const strategy = getStrategy(body.jurisdiction);
  if (!strategy) {
    return c.json(
      { error: `Unsupported jurisdiction: ${body.jurisdiction}` },
      HttpStatusCodes.BAD_REQUEST,
    );
  }

  const company = await strategy.resolveByRegistrationNumber(body.registration_number);
  if (!company) {
    return c.json(
      { error: `Company not found: ${body.registration_number}` },
      HttpStatusCodes.NOT_FOUND,
    );
  }

  const queryId = crypto.randomUUID();
  const sourceResults = await runSources(company, strategy.sources);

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

  return c.json(
    {
      query_id: queryId,
      queried_at: new Date().toISOString(),
      profile,
      risk,
      meta: {
        completeness_score: overall,
        completeness_by_block: byBlock,
        sources: sourceResults.map((r) => ({ name: r.source, status: r.status })),
      },
    },
    HttpStatusCodes.OK,
  );
};

export const assessRouter = new OpenAPIHono().openapi(assessRoute, assessHandler);
