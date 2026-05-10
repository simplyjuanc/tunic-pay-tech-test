import { CompanyProfileSchema, type CompanyProfile, type ResolvedCompany } from "@tunic/models";
import { buildStructureProfilePrompt } from "./prompts/company-profile.prompt.js";
import { structureWithRetry } from "../../../llm/pipeline.js";

export async function structureProfile(
  raw: { profile: unknown; insolvency: unknown },
  company: ResolvedCompany,
  queryId: string
): Promise<CompanyProfile> {
  return structureWithRetry({
    promptBuilder: buildStructureProfilePrompt,
    parser: CompanyProfileSchema.safeParse,
    initialPromptParams: { company, raw },
    retryPromptParams: (feedback) => ({ company, raw, correctionFeedback: feedback }),
    queryId,
    errorMessage: "LLM structuring failed after retry",
  });
}
