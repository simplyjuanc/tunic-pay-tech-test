import { OpenAPIHono } from "@hono/zod-openapi";

// Phase 8: implement full assessment pipeline
export const assessRouter = new OpenAPIHono();

assessRouter.post("/", (c) => {
  return c.json({ error: "Not implemented" }, 501);
});
