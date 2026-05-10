import { z } from '@hono/zod-openapi'
import type { ResolvedCompany, CompanyCandidate } from './company-candidate.js'

export const SourceResultSchema = z
  .object({
    source: z.string(),
    status: z.enum(['ok', 'error', 'timeout', 'no_data']),
    raw: z.unknown().nullable(),
  })
  .openapi({ title: 'SourceResult', description: 'Raw result returned by a data source' })
export type SourceResult = z.infer<typeof SourceResultSchema>

export type DataSourceRole = 'company_profile' | 'insolvency' | 'web_search'

export interface DataSource {
  name: string
  role: DataSourceRole
  timeoutMs: number
  run: (company: ResolvedCompany) => Promise<SourceResult>
}

export interface JurisdictionStrategy {
  sources: DataSource[]
  resolveByRegistrationNumber(n: string): Promise<ResolvedCompany | null>
  searchByName(name: string): Promise<CompanyCandidate[]>
  normalise(raw: unknown): ResolvedCompany
}
