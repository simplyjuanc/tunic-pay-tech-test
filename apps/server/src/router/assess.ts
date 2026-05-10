import { OpenAPIHono } from "@hono/zod-openapi";
import * as HTTPStatusCodes from "stoker/http-status-codes";

// Phase 8: implement full assessment pipeline
export const assessRouter = new OpenAPIHono();

assessRouter.post("/", (c) => {
  return c.json({ error: "Not implemented" }, HTTPStatusCodes.NOT_IMPLEMENTED);
});
