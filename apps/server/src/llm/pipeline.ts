import { callLLM, MODEL } from "./client.js";
import { logLLMCall } from "./assessment-log.js";

export type ParseResult<T> =
  | { success: true; data: T }
  | { success: false; error: { flatten: () => unknown } };

export type LlmParseResult<T> =
  | { success: true; data: T }
  | { success: false; feedback: string };

type TryParseWithPromptOptions<T, TPromptParams> = {
  promptBuilder: (params: TPromptParams) => string;
  promptParams: TPromptParams;
  parser: (data: unknown) => ParseResult<T>;
  completenessScore: number;
  queryId: string;
};

type StructureWithRetryOptions<T, TPromptParams> = {
  promptBuilder: (params: TPromptParams) => string;
  parser: (data: unknown) => ParseResult<T>;
  initialPromptParams: TPromptParams;
  retryPromptParams: (feedback: string) => TPromptParams;
  queryId: string;
  errorMessage: string;
  initialCompletenessScore?: number;
  retryCompletenessScore?: number;
};

export async function structureWithRetry<T, TPromptParams>({
  promptBuilder,
  parser,
  initialPromptParams,
  retryPromptParams,
  queryId,
  errorMessage,
  initialCompletenessScore = 1,
  retryCompletenessScore = 0.5,
}: StructureWithRetryOptions<T, TPromptParams>): Promise<T> {
  let result = await tryParseWithPrompt({
    promptBuilder,
    promptParams: initialPromptParams,
    parser,
    completenessScore: initialCompletenessScore,
    queryId,
  });

  if (result.success) {
    return result.data;
  }

  result = await tryParseWithPrompt({
    promptBuilder,
    promptParams: retryPromptParams(result.feedback),
    parser,
    completenessScore: retryCompletenessScore,
    queryId,
  });

  if (result.success) {
    return result.data;
  }

  throw new Error(`${errorMessage}: ${result.feedback}`);
}



async function tryParseWithPrompt<T, TPromptParams>({
  promptBuilder,
  promptParams,
  parser,
  completenessScore,
  queryId,
}: TryParseWithPromptOptions<T, TPromptParams>): Promise<LlmParseResult<T>> {
  const prompt = promptBuilder(promptParams);
  const response = await callLLM(prompt);
  const parse = parser(response.data);

  if (parse.success) {
    logLLMCall({ queryId, prompt, model: MODEL, completionTokens: response.completionTokens, completenessScore });
    return { success: true, data: parse.data };
  }

  return { success: false, feedback: JSON.stringify(parse.error.flatten()) };
}
