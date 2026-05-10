import { z } from '@hono/zod-openapi'

export const CompanyCandidateSchema = z
  .object({
    company_name: z.string(),
    registration_number: z.string(),
    status: z.enum(['active', 'dissolved', 'liquidation', 'unknown']),
    incorporated_on: z.string().nullable(),
  })
  .openapi({ title: 'CompanyCandidate', description: 'A candidate company returned from a search' })
export type CompanyCandidate = z.infer<typeof CompanyCandidateSchema>

export const CompanySearchResponseSchema = z
  .object({
    candidates: z.array(CompanyCandidateSchema),
  })
  .openapi({ title: 'CompanySearchResponse', description: 'List of candidate companies matching a search query' })
export type CompanySearchResponse = z.infer<typeof CompanySearchResponseSchema>

export const ResolvedCompanySchema = z
  .object({
    company_name: z.string(),
    registration_number: z.string(),
    jurisdiction: z.string(),
  })
  .openapi({ title: 'ResolvedCompany', description: 'A uniquely resolved company identity' })
export type ResolvedCompany = z.infer<typeof ResolvedCompanySchema>
