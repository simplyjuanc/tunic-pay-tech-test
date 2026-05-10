import { z } from 'zod'
import { CompanyRiskAssessmentSchema } from './responses.js'

export const SourceCompleteEventSchema = z.object({
  type: z.literal('source_complete'),
  source: z.string(),
  status: z.enum(['ok', 'error', 'timeout', 'no_data']),
})
export type SourceCompleteEvent = z.infer<typeof SourceCompleteEventSchema>

export const ResultEventSchema = z.object({
  type: z.literal('result'),
  data: CompanyRiskAssessmentSchema,
})
export type ResultEvent = z.infer<typeof ResultEventSchema>

export const DoneEventSchema = z.object({
  type: z.literal('done'),
})
export type DoneEvent = z.infer<typeof DoneEventSchema>

export const AssessmentEventSchema = z.discriminatedUnion('type', [
  SourceCompleteEventSchema,
  ResultEventSchema,
  DoneEventSchema,
])
export type AssessmentEvent = z.infer<typeof AssessmentEventSchema>
