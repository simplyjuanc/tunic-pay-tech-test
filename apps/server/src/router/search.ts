import { createRoute, type RouteHandler, OpenAPIHono } from "@hono/zod-openapi";
import {
  CompanySearchRequestSchema,
  CompanySearchResponseSchema,
  type CompanyCandidate,
  type CompanySearchRequest,
  type JurisdictionStrategy,
} from "@tunic/models";
import { z } from "zod";
import * as HttpStatusCodes from "stoker/http-status-codes";
import { toJsonBody } from "../utils/json-utils.js";
import { getStrategy } from "../services/search/registry.js";
import { setCachedCompany, makeCacheKey } from "../services/search/company-cache.js";

const searchRoute = createRoute({
  tags: ["Search"],
  path: "/",
  method: "post",
  request: {
    body: {
      content: { "application/json": { schema: CompanySearchRequestSchema } },
    },
  },
  responses: {
    [HttpStatusCodes.OK]: toJsonBody(
      CompanySearchResponseSchema,
      "Candidate companies matching the search query",
    ),
    [HttpStatusCodes.BAD_REQUEST]: toJsonBody(
      z.object({ error: z.unknown() }),
      "Validation error",
    ),
  },
});

const searchHandler: RouteHandler<typeof searchRoute> = async (c) => {
  const body = c.req.valid("json") satisfies CompanySearchRequest;

  const strategy = getStrategy(body.jurisdiction);
  if (!strategy) {
    return c.json({ error: `Unsupported jurisdiction: ${body.jurisdiction}` }, HttpStatusCodes.BAD_REQUEST);
  }

  const candidates: CompanyCandidate[] = await fetchCandidatesFromName(body, strategy);

  return c.json({ candidates }, HttpStatusCodes.OK);
};


async function fetchCandidatesFromName(body: CompanySearchRequest, strategy: JurisdictionStrategy) {
  let candidates: CompanyCandidate[] = [];

  if (body.registration_number) {
    const company = await strategy.resolveByRegistrationNumber(body.registration_number);
    if (company) {
      setCachedCompany(makeCacheKey(body.jurisdiction, company.registration_number), company);
      candidates = [{ ...company, status: "active" as const, incorporated_on: null }];
    }
  }

  if (body.company_name) {
    candidates = await strategy.searchByName(body.company_name);
    for (const c of candidates) {
      setCachedCompany(
        makeCacheKey(body.jurisdiction, c.registration_number),
        { company_name: c.company_name, registration_number: c.registration_number, jurisdiction: body.jurisdiction },
      );
    }
  }
  return candidates;
}


export const searchRouter = new OpenAPIHono().openapi(searchRoute, searchHandler);
