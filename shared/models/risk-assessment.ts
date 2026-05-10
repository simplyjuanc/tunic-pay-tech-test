import { z } from 'zod'

export const RiskFactorSchema = z.object({
  id: z.string(),
  label: z.string(),
  severity: z.enum(['low', 'medium', 'high']),
})
export type RiskFactor = z.infer<typeof RiskFactorSchema>

export const RiskAssessmentSchema = z.object({
  level: z.enum(['low', 'medium', 'high']),
  score: z.number(),
  factors: z.array(RiskFactorSchema),
})
export type RiskAssessment = z.infer<typeof RiskAssessmentSchema>
