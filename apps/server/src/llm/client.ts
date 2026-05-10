import { env } from "../env.js";
import { OpenRouter } from "@openrouter/sdk";

export const MODEL = env.OPENROUTER_MODEL;

const client = new OpenRouter({ apiKey: env.OPENROUTER_API_KEY });

export type LLMResult = { data: unknown; completionTokens: number };

export async function callLLM(prompt: string): Promise<LLMResult> {
  
  const completion = await client.chat.send({
    chatRequest: {
      model: MODEL,
      messages: [{ role: "user", content: prompt }],
      responseFormat: { type: "json_object" },
    },
  });

  const content = completion.choices[0]?.message.content;
  if (!content) throw new Error("OpenRouter returned empty content");

  return {
    data: JSON.parse(content),
    completionTokens: completion.usage?.completionTokens ?? 0,
  };
}
