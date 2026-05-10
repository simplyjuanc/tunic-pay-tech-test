import { z } from '@hono/zod-openapi'

export const CompanySearchRequestSchema = z
  .object({
    company_name: z.string().optional(),
    registration_number: z.string().optional(),
    jurisdiction: z.string(),
  })
  .openapi({ title: 'CompanySearchRequest', description: 'Query parameters for searching companies' })
export type CompanySearchRequest = z.infer<typeof CompanySearchRequestSchema>

export const CompanyAssessRequestSchema = z
  .object({
    company_name: z.string(),
    registration_number: z.string(),
    jurisdiction: z.string(),
  })
  .openapi({ title: 'CompanyAssessRequest', description: 'Request body to trigger a company risk assessment' })
export type CompanyAssessRequest = z.infer<typeof CompanyAssessRequestSchema>
