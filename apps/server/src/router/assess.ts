import { createRoute, OpenAPIHono, type RouteHandler } from "@hono/zod-openapi";
import {
  CompanyAssessRequestSchema,
  CompanyRiskAssessmentSchema,
  type CompanyAssessRequest,
  type JurisdictionStrategy,
} from "@tunic/models";
import { z } from "zod";
import * as HttpStatusCodes from "stoker/http-status-codes";
import { getStrategy } from "../services/search/registry.js";
import { toJsonBody } from "../utils/json-utils.js";
import { runAssessment } from "../services/assessment/run-assessment.js";
import { getCachedAssessment, getCachedCompany, makeCacheKey, setCachedAssessment, setCachedCompany } from "../store/store.js";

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

  const { company, cacheKey } = await resolveCompany(body, strategy);
  if (!company) {
    return c.json(
      { error: `Company not found: ${body.registration_number}` },
      HttpStatusCodes.NOT_FOUND,
    );
  }
  if (!getCachedCompany(cacheKey)) {
    setCachedCompany(cacheKey, company);
  }

  const queryId = crypto.randomUUID();
  let result = getCachedAssessment(cacheKey);
  if (!result) {
    result = await runAssessment(company, strategy.sources, queryId);
    setCachedAssessment(cacheKey, result);
  }

  return c.json(result, HttpStatusCodes.OK);
};

async function resolveCompany(body: CompanyAssessRequest, strategy: JurisdictionStrategy) {
  const cacheKey = makeCacheKey(body.jurisdiction, body.registration_number);
  const company = getCachedCompany(cacheKey)
    ?? await strategy.resolveByRegistrationNumber(body.registration_number);
  return { company, cacheKey };
}


export const assessRouter = new OpenAPIHono().openapi(assessRoute, assessHandler);
