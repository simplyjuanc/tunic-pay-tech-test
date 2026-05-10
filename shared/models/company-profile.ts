import { z } from 'zod'
import { AdverseMediaSchema } from './adverse-media.js'

export const CompanySchema = z.object({
  name: z.string(),
  registration_number: z.string(),
  jurisdiction: z.string(),
  status: z.enum(['active', 'dissolved', 'liquidation', 'unknown']),
  incorporated_on: z.string().nullable(),
  company_type: z.string().nullable(),
  registered_address: z.string().nullable(),
})
export type Company = z.infer<typeof CompanySchema>

export const DirectorSchema = z.object({
  name: z.string(),
  role: z.string(),
  appointed_on: z.string().nullable(),
  resigned_on: z.string().nullable(),
  nationality: z.string().nullable(),
})
export type Director = z.infer<typeof DirectorSchema>

export const FilingSchema = z.object({
  type: z.string(),
  description: z.string().nullable(),
  date: z.string(),
  status: z.enum(['filed', 'overdue', 'unknown']),
})
export type Filing = z.infer<typeof FilingSchema>

export const InsolvencyCaseSchema = z.object({
  type: z.string(),
  date: z.string().nullable(),
  practitioners: z.array(z.string()),
})
export type InsolvencyCase = z.infer<typeof InsolvencyCaseSchema>

export const InsolvencyRecordSchema = z.object({
  has_insolvency_history: z.boolean(),
  cases: z.array(InsolvencyCaseSchema),
})
export type InsolvencyRecord = z.infer<typeof InsolvencyRecordSchema>

export const CompanyProfileSchema = z.object({
  company: CompanySchema,
  directors: z.array(DirectorSchema),
  recent_filings: z.array(FilingSchema),
  insolvency: InsolvencyRecordSchema.nullable(),
  adverse_media: AdverseMediaSchema.nullable(),
})
export type CompanyProfile = z.infer<typeof CompanyProfileSchema>
