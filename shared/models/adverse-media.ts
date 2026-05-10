import { z } from 'zod'

export const WebSearchResultSchema = z.object({
  url: z.string(),
  title: z.string(),
  snippet: z.string(),
})
export type WebSearchResult = z.infer<typeof WebSearchResultSchema>

export const AdverseFlagSchema = z.enum([
  'scam_report',
  'fraud',
  'legal_action',
  'regulatory_action',
  'data_breach',
  'negative_review_pattern',
  'other',
])
export type AdverseFlag = z.infer<typeof AdverseFlagSchema>

export const AdverseMediaMentionSchema = z.object({
  url: z.string(),
  headline: z.string(),
  summary: z.string(),
  flags: z.array(AdverseFlagSchema),
  sentiment: z.enum(['positive', 'neutral', 'negative']),
})
export type AdverseMediaMention = z.infer<typeof AdverseMediaMentionSchema>

export const AdverseMediaSchema = z.object({
  mentions: z.array(AdverseMediaMentionSchema),
  overall_sentiment: z.enum(['positive', 'neutral', 'negative', 'mixed']),
  has_adverse_signals: z.boolean(),
})
export type AdverseMedia = z.infer<typeof AdverseMediaSchema>
