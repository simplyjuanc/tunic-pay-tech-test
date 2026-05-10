import { useState } from 'react'
import type { CompanyCandidate } from '@tunic/models'

interface SearchParams {
  name: string
  regNum: string
}

export function useCompanySearch() {
  const [loading, setLoading] = useState(false)
  const [candidates, setCandidates] = useState<CompanyCandidate[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const search = async ({ name, regNum }: SearchParams): Promise<CompanyCandidate[] | null> => {
    setLoading(true)
    setCandidates(null)
    setError(null)

    try {
      const res = await fetch('/api/v1/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_name: name || undefined,
          registration_number: regNum || undefined,
          jurisdiction: 'GB',
        }),
      })

      if (!res.ok) {
        setError('Search failed. Please try again.')
        return null
      }

      const data: { candidates: CompanyCandidate[] } = await res.json()
      setCandidates(data.candidates)
      return data.candidates
    } catch {
      setError('Could not reach the server. Is it running?')
      return null
    } finally {
      setLoading(false)
    }
  }

  return { loading, candidates, error, search, setCandidates }
}
