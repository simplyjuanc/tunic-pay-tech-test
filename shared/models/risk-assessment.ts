import { z } from '@hono/zod-openapi'

export const RiskFactorSchema = z
  .object({
    id: z.string(),
    label: z.string(),
    severity: z.enum(['low', 'medium', 'high']),
  })
  .openapi({ title: 'RiskFactor', description: 'An individual risk factor contributing to the overall assessment' })
export type RiskFactor = z.infer<typeof RiskFactorSchema>

export const RiskAssessmentSchema = z
  .object({
    level: z.enum(['low', 'medium', 'high']),
    score: z.number(),
    factors: z.array(RiskFactorSchema),
  })
  .openapi({ title: 'RiskAssessment', description: 'Overall risk assessment with score and contributing factors' })
export type RiskAssessment = z.infer<typeof RiskAssessmentSchema>
