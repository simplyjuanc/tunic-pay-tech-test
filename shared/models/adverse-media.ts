import { z } from '@hono/zod-openapi'

export const WebSearchResultSchema = z
  .object({
    url: z.string(),
    title: z.string(),
    snippet: z.string(),
  })
  .openapi({ title: 'WebSearchResult', description: 'A web search result entry' })
export type WebSearchResult = z.infer<typeof WebSearchResultSchema>

export const AdverseFlagSchema = z
  .enum([
    'scam_report',
    'fraud',
    'legal_action',
    'regulatory_action',
    'data_breach',
    'negative_review_pattern',
    'other',
  ])
  .openapi({ title: 'AdverseFlag', description: 'Categories of adverse signals found in media' })
export type AdverseFlag = z.infer<typeof AdverseFlagSchema>

export const AdverseMediaMentionSchema = z
  .object({
    url: z.string(),
    headline: z.string(),
    summary: z.string(),
    flags: z.array(AdverseFlagSchema),
    sentiment: z.enum(['positive', 'neutral', 'negative']),
  })
  .openapi({ title: 'AdverseMediaMention', description: 'A single adverse media mention with sentiment and flags' })
export type AdverseMediaMention = z.infer<typeof AdverseMediaMentionSchema>

export const AdverseMediaSchema = z
  .object({
    mentions: z.array(AdverseMediaMentionSchema),
    overall_sentiment: z.enum(['positive', 'neutral', 'negative', 'mixed']),
    has_adverse_signals: z.boolean(),
  })
  .openapi({ title: 'AdverseMedia', description: 'Aggregated adverse media findings for a company' })
export type AdverseMedia = z.infer<typeof AdverseMediaSchema>
