import { useState } from 'react'
import { Search } from 'lucide-react'
import type { CompanyCandidate } from '@tunic/models'
import { CandidateAutocomplete } from './CandidateAutocomplete'
import { useCompanySearch } from '../hooks/useCompanySearch'

interface Props {
  onSelect: (candidate: CompanyCandidate) => void
  disabled?: boolean
}

export function SearchForm({ onSelect, disabled }: Props) {
  const [name, setName] = useState('')
  const [regNum, setRegNum] = useState('')
  const { loading, candidates, error, search, setCandidates } = useCompanySearch()

  const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!name.trim() && !regNum.trim()) return

    const results = await search({ name: name.trim(), regNum: regNum.trim() })
    if (results?.length === 1) {
      onSelect(results[0])
    }
  }

  const handleSelect = (c: CompanyCandidate) => {
    setCandidates(null)
    onSelect(c)
  }

  return (
    <div>
      <form onSubmit={handleSubmit} className="flex gap-2">
        <div className="flex-1 min-w-0 space-y-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Company name"
            disabled={disabled || loading}
            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
          />
          <div className="flex gap-2">
            <input
              type="text"
              value={regNum}
              onChange={(e) => setRegNum(e.target.value)}
              placeholder="Registration number (optional)"
              disabled={disabled || loading}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
            />
            <select
              disabled
              className="px-3 py-2 border border-gray-200 rounded-lg text-sm bg-gray-50 text-gray-400 cursor-not-allowed"
              defaultValue="GB"
            >
              <option value="GB">GB</option>
            </select>
          </div>
        </div>
        <button
          type="submit"
          disabled={disabled || loading || (!name.trim() && !regNum.trim())}
          className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors self-start"
        >
          <Search className="w-4 h-4" />
          {loading ? 'Searching…' : 'Search'}
        </button>
      </form>

      {error && (
        <p className="mt-3 text-sm text-red-600">{error}</p>
      )}

      {candidates !== null && candidates.length === 0 && (
        <p className="mt-3 text-sm text-gray-500">No companies found. Try a different search term.</p>
      )}

      {candidates !== null && candidates.length > 1 && (
        <CandidateAutocomplete candidates={candidates} onSelect={handleSelect} />
      )}
    </div>
  )
}
