import { z } from '@hono/zod-openapi'
import { CompanyProfileSchema } from './company-profile.js'
import { RiskAssessmentSchema } from './risk-assessment.js'

export const BlockCompletenessSchema = z
  .object({
    company_identity: z.number(),
    directors: z.number(),
    filings: z.number(),
    insolvency: z.number(),
    adverse_media: z.number(),
  })
  .openapi({ title: 'BlockCompleteness', description: 'Completeness scores per data block' })
export type BlockCompleteness = z.infer<typeof BlockCompletenessSchema>

export const DataSourceMetaSchema = z
  .object({
    name: z.string(),
    status: z.enum(['ok', 'error', 'timeout', 'no_data']),
  })
  .openapi({ title: 'DataSourceMeta', description: 'Status metadata for a single data source' })
export type DataSourceMeta = z.infer<typeof DataSourceMetaSchema>

export const MetaSchema = z
  .object({
    completeness_score: z.number(),
    completeness_by_block: BlockCompletenessSchema,
    sources: z.array(DataSourceMetaSchema),
  })
  .openapi({ title: 'Meta', description: 'Assessment metadata including completeness and source statuses' })
export type Meta = z.infer<typeof MetaSchema>

export const CompanyRiskAssessmentSchema = z
  .object({
    query_id: z.string(),
    queried_at: z.string(),
    profile: CompanyProfileSchema,
    risk: RiskAssessmentSchema,
    meta: MetaSchema,
  })
  .openapi({ title: 'CompanyRiskAssessment', description: 'Full risk assessment result for a company' })
export type CompanyRiskAssessment = z.infer<typeof CompanyRiskAssessmentSchema>
