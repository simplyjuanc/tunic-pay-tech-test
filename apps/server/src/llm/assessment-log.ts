import { createHash } from "node:crypto";
import { appendFileSync, mkdirSync } from "node:fs";

export function logLLMCall(opts: {
  queryId: string;
  prompt: string;
  model: string;
  completionTokens: number;
  completenessScore: number;
}) {
  mkdirSync("logs", { recursive: true });
  const record = {
    ts: new Date().toISOString(),
    query_id: opts.queryId,
    prompt_hash: createHash("sha256").update(opts.prompt).digest("hex").slice(0, 8),
    model: opts.model,
    completion_tokens: opts.completionTokens,
    completeness_score: opts.completenessScore,
  };
  appendFileSync("logs/assessments.ndjson", `${JSON.stringify(record)}\n`);
}
