import { z } from "zod";
import { AdverseMediaSchema, type ResolvedCompany, type WebSearchResult } from "@tunic/models";
import { buildPrompt, injectParams, loadTemplate } from "./template.js";

export const VERSION = "1";

const SCHEMA = JSON.stringify(z.toJSONSchema(AdverseMediaSchema), null, 2);
const TEMPLATE = loadTemplate("adverse-media.txt");

export type StructureAdverseMediaParams = {
  company: ResolvedCompany;
  results: WebSearchResult[];
  correctionFeedback?: string;
};

export function buildAdverseMediaPrompt(params: StructureAdverseMediaParams): string {
  const { company, results, correctionFeedback } = params;
  const template = injectParams(TEMPLATE, {
    company_name: company.company_name,
    registration_number: company.registration_number,
    schema: SCHEMA,
    results: JSON.stringify(results, null, 2),
  });
  return buildPrompt(template, correctionFeedback);
}
