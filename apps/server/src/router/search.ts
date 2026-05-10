import { createRoute, type RouteHandler, OpenAPIHono } from "@hono/zod-openapi";
import {
  CompanySearchRequestSchema,
  CompanySearchResponseSchema,
  type CompanyCandidate,
} from "@tunic/models";
import { z } from "zod";
import * as HttpStatusCodes from "stoker/http-status-codes";
import { toJsonBody } from "../utils/json-utils.js";
import { companiesHouseStrategy } from "../data-sources/strategies/companies-house.js";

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
  const body = c.req.valid("json");
  let candidates: Awaited<CompanyCandidate[]> = [];

  if (body.registration_number) {
    const company = await companiesHouseStrategy.resolveByRegistrationNumber(
      body.registration_number,
    );
    if (company) {
      candidates = [{ ...company, status: "active" as const, incorporated_on: null }];
    }
  } else if (body.company_name) {
    candidates = await companiesHouseStrategy.searchByName(body.company_name);
  }

  return c.json({ candidates }, HttpStatusCodes.OK);
};

export const searchRouter = new OpenAPIHono().openapi(searchRoute, searchHandler);
