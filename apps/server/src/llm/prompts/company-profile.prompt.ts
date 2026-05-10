import { z } from "zod";
import { CompanyProfileSchema, type ResolvedCompany } from "@tunic/models";
import { buildPrompt, injectParams, loadTemplate } from "./template.js";

export const VERSION = "1";

const SCHEMA = JSON.stringify(z.toJSONSchema(CompanyProfileSchema), null, 2);
const TEMPLATE = loadTemplate("structure-profile.txt");

export type StructureProfileParams = {
  company: ResolvedCompany;
  raw: { profile: unknown; insolvency: unknown };
  correctionFeedback?: string;
};

export function buildStructureProfilePrompt(params: StructureProfileParams): string {
  const { company, raw, correctionFeedback } = params;
  const template = injectParams(TEMPLATE, {
    company_name: company.company_name,
    registration_number: company.registration_number,
    jurisdiction: company.jurisdiction,
    schema: SCHEMA,
    raw: JSON.stringify(raw, null, 2),
  });
  return buildPrompt(template, correctionFeedback);
}
