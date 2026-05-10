import { Hono } from "hono";
import { streamSSE, type SSEStreamingApi } from "hono/streaming";
import {
  CompanyAssessRequestSchema,
  CompanyRiskAssessmentSchema,
  type CompanyAssessRequest,
  type CompanyRiskAssessment,
  type JurisdictionStrategy,
  type ResolvedCompany,
  type SourceCompleteEvent,
} from "@tunic/models";
import { getStrategy } from "../services/search/registry.js";
import { runAssessment } from "../services/assessment/run-assessment.js";
import {
  getCachedAssessment,
  getCachedCompany,
  makeCacheKey,
  setCachedAssessment,
  setCachedCompany,
} from "../store/store.js";

const ASSESSMENT_TIMEOUT_MS = 30_000;

// OpenAPIHono actually does not support streaming events...
export const assessRouter = new Hono().post("/", async (c) => {
  const body = await c.req.json();
  const parsed = CompanyAssessRequestSchema.safeParse(body);
  if (!parsed.success) return c.json({ error: "Invalid request" }, 400);

  const strategy = getStrategy(parsed.data.jurisdiction);
  if (!strategy) {
    return c.json({ error: `Unsupported jurisdiction: ${parsed.data.jurisdiction}` }, 400);
  }

  const { company, cacheKey } = await resolveCompany(parsed.data, strategy);
  if (!company) {
    return c.json({ error: `Company not found: ${parsed.data.registration_number}` }, 404);
  }
  if (!getCachedCompany(cacheKey)) setCachedCompany(cacheKey, company);

  return streamSSE(c, (stream) => streamAssessment(stream, company, strategy, cacheKey, ASSESSMENT_TIMEOUT_MS));
});


async function streamAssessment(
  stream: SSEStreamingApi,
  company: ResolvedCompany,
  strategy: JurisdictionStrategy,
  cacheKey: string,
  timeoutMs: number,
) {
  const queryId = crypto.randomUUID();
  const cached = getCachedAssessment(cacheKey);

  let result: CompanyRiskAssessment;
  if (cached) {
    result = cached;
  } else {
    const abortController = new AbortController();
    const timer = setTimeout(() => abortController.abort(), timeoutMs);

    try {
      result = await Promise.race([
        runAssessment(
          company,
          strategy.sources,
          queryId,
          (event: SourceCompleteEvent) => stream.writeSSE({ data: JSON.stringify(event) }),
        ),
        new Promise<never>((_, reject) =>
          abortController.signal.addEventListener("abort", () =>
            reject(new Error("timeout")),
          ),
        ),
      ]);
    } catch (err) {
      const isTimeout = err instanceof Error && err.message === "timeout";
      await stream.writeSSE({
        data: JSON.stringify({
          type: "error",
          message: isTimeout
            ? "Assessment timed out. Please try again."
            : "Assessment failed. Please try again.",
        }),
      });
      return;
    } finally {
      clearTimeout(timer);
    }

    setCachedAssessment(cacheKey, result);
  }

  const validated = CompanyRiskAssessmentSchema.safeParse(result);
  if (!validated.success) {
    await stream.writeSSE({ data: JSON.stringify({ type: "error", message: "Assessment validation failed" }) });
    return;
  }

  await stream.writeSSE({ data: JSON.stringify({ type: "result", data: validated.data }) });
  await stream.writeSSE({ data: JSON.stringify({ type: "done" }) });
}

async function resolveCompany(body: CompanyAssessRequest, strategy: JurisdictionStrategy) {
  const cacheKey = makeCacheKey(body.jurisdiction, body.registration_number);
  const company =
    getCachedCompany(cacheKey) ?? (await strategy.resolveByRegistrationNumber(body.registration_number));
  return { company, cacheKey };
}
