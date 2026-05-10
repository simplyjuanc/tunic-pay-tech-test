import { z } from '@hono/zod-openapi'
import { CompanyRiskAssessmentSchema } from './responses.js'

export const SourceCompleteEventSchema = z
  .object({
    type: z.literal('source_complete'),
    source: z.string(),
    status: z.enum(['ok', 'error', 'timeout', 'no_data']),
  })
  .openapi({ title: 'SourceCompleteEvent', description: 'Emitted when a data source finishes fetching' })
export type SourceCompleteEvent = z.infer<typeof SourceCompleteEventSchema>

export const ResultEventSchema = z
  .object({
    type: z.literal('result'),
    data: CompanyRiskAssessmentSchema,
  })
  .openapi({ title: 'ResultEvent', description: 'Emitted when the full risk assessment result is ready' })
export type ResultEvent = z.infer<typeof ResultEventSchema>

export const DoneEventSchema = z
  .object({
    type: z.literal('done'),
  })
  .openapi({ title: 'DoneEvent', description: 'Emitted when the assessment stream is complete' })
export type DoneEvent = z.infer<typeof DoneEventSchema>

export const ErrorEventSchema = z
  .object({
    type: z.literal('error'),
    message: z.string(),
  })
  .openapi({ title: 'ErrorEvent', description: 'Emitted when the assessment fails or times out' })
export type ErrorEvent = z.infer<typeof ErrorEventSchema>

export const AssessmentEventSchema = z
  .discriminatedUnion('type', [SourceCompleteEventSchema, ResultEventSchema, DoneEventSchema, ErrorEventSchema])
  .openapi({ title: 'AssessmentEvent', description: 'Union of all SSE events emitted during a risk assessment' })
export type AssessmentEvent = z.infer<typeof AssessmentEventSchema>
