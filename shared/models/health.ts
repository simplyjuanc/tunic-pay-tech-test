import { z } from "@hono/zod-openapi";

export const HealthResponseSchema = z
  .object({
    status: z.string(),
  })
  .openapi({
    title: "HealthResponse",
    description: "A simple health check response",
  });

  export type HealthResponse = z.infer<typeof HealthResponseSchema>