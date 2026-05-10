import { z } from 'zod'

export const CompanySearchRequestSchema = z.object({
  company_name: z.string().optional(),
  registration_number: z.string().optional(),
  jurisdiction: z.string(),
})
export type CompanySearchRequest = z.infer<typeof CompanySearchRequestSchema>

export const CompanyAssessRequestSchema = z.object({
  company_name: z.string(),
  registration_number: z.string(),
  jurisdiction: z.string(),
})
export type CompanyAssessRequest = z.infer<typeof CompanyAssessRequestSchema>
