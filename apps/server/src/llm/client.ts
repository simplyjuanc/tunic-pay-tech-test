import { env } from "../env.js";
import { OpenRouter } from "@openrouter/sdk";
import { logger } from "../utils/logger.js";

export const MODEL = env.OPENROUTER_MODEL;

const client = new OpenRouter({ apiKey: env.OPENROUTER_API_KEY });

export type LLMResult = { data: unknown; completionTokens: number };

export async function callLLM(prompt: string): Promise<LLMResult> {
  logger.debug("llm: sending request", { model: MODEL, promptChars: prompt.length, responseFormat: "json_object" });

  let completion: Awaited<ReturnType<typeof client.chat.send>>;
  try {
    completion = await client.chat.send({
      chatRequest: {
        model: MODEL,
        messages: [{ role: "user", content: prompt }],
        responseFormat: { type: "json_object" },
      },
    });
  } catch (err) {
    logger.error("llm: api call failed", { model: MODEL, err: String(err) });
    throw err;
  }

  const content = completion.choices[0]?.message.content;
  
  logger.debug("llm: response received", {
    model: MODEL,
    completionTokens: completion.usage?.completionTokens ?? 0,
    hasContent: !!content,
  });

  if (!content) throw new Error("OpenRouter returned empty content");
  return {
    data: JSON.parse(content),
    completionTokens: completion.usage?.completionTokens ?? 0,
  };
}
