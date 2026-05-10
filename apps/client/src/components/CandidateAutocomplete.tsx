import { useState } from 'react'
import type { CompanyCandidate } from '@tunic/models'

interface Props {
  candidates: CompanyCandidate[]
  onSelect: (c: CompanyCandidate) => void
}

const STATUS_COLORS: Record<string, string> = {
  active: 'bg-green-100 text-green-800',
  dissolved: 'bg-red-100 text-red-800',
  liquidation: 'bg-red-100 text-red-800',
  unknown: 'bg-gray-100 text-gray-600',
}

export function CandidateAutocomplete({ candidates, onSelect }: Props) {
  const [filter, setFilter] = useState('')

  const filtered = candidates.filter((c) => {
    const q = filter.toLowerCase()
    return (
      c.company_name.toLowerCase().includes(q) ||
      c.registration_number.toLowerCase().includes(q) ||
      c.status.toLowerCase().includes(q) ||
      (c.incorporated_on ?? '').toLowerCase().includes(q)
    )
  })

  return (
    <div className="mt-3 border border-gray-200 rounded-lg overflow-hidden bg-white shadow-sm">
      <div className="p-2 border-b border-gray-100">
        <input
          type="text"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter results…"
          className="w-full px-3 py-1.5 text-sm border border-gray-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          autoFocus
        />
      </div>
      <ul className="max-h-72 overflow-y-auto divide-y divide-gray-50">
        {filtered.length === 0 && (
          <li className="px-4 py-3 text-sm text-gray-500">No matches</li>
        )}
        {filtered.map((candidate) => (
          <CandidateItem key={candidate.registration_number} c={candidate} onSelect={onSelect} />
        ))}
      </ul>
    </div>
  )
}

function CandidateItem({c: candidate, onSelect}: {c: CompanyCandidate, onSelect: (c: CompanyCandidate) => void}){
  return <li
    key={candidate.registration_number}
    className="flex items-center justify-between px-4 py-3 hover:bg-blue-50 cursor-pointer transition-colors"
    onClick={() => onSelect(candidate)}
  >
    <div className="min-w-0">
      <p className="text-sm font-medium text-gray-900 truncate">{candidate.company_name}</p>
      <p className="text-xs text-gray-500 mt-0.5">{candidate.registration_number}</p>
    </div>
    <div className="flex items-center gap-2 ml-4 shrink-0">
      {candidate.incorporated_on && (
        <span className="text-xs text-gray-400">{candidate.incorporated_on}</span>
      )}
      <span
        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium capitalize ${STATUS_COLORS[candidate.status] ?? STATUS_COLORS.unknown}`}
      >
        {candidate.status}
      </span>
    </div>
  </li>
}
