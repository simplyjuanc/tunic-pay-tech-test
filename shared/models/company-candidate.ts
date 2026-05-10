import { z } from 'zod'

export const CompanyCandidateSchema = z.object({
  company_name: z.string(),
  registration_number: z.string(),
  status: z.enum(['active', 'dissolved', 'liquidation', 'unknown']),
  incorporated_on: z.string().nullable(),
})
export type CompanyCandidate = z.infer<typeof CompanyCandidateSchema>

export const CompanySearchResponseSchema = z.object({
  candidates: z.array(CompanyCandidateSchema),
})
export type CompanySearchResponse = z.infer<typeof CompanySearchResponseSchema>

export const ResolvedCompanySchema = z.object({
  company_name: z.string(),
  registration_number: z.string(),
  jurisdiction: z.string(),
})
export type ResolvedCompany = z.infer<typeof ResolvedCompanySchema>
