import { createRoute, type RouteHandler, OpenAPIHono } from "@hono/zod-openapi";
import { HealthResponseSchema } from "@tunic/models";

const healthRoute = createRoute({
  tags: ["Health"],
  path: `/`,
  method: "get",
  responses: {
    200: {
      description: "Service is healthy",
      content: {
        "application/json": { schema: HealthResponseSchema },
      },
    },
  },
});

const healthHandler: RouteHandler<typeof healthRoute> = async (c) => {
  return c.json({ status: "healthy" }, 200);
};

export const healthRouter = new OpenAPIHono().openapi(healthRoute, healthHandler);