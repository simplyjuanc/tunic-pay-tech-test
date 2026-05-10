import { FileText } from 'lucide-react'
import type { Filing } from '@tunic/models'
import { SectionCard } from '../ui/SectionCard'
import { CompletenessBar } from '../ui/CompletenessBar'

interface Props {
  filings: Filing[]
  completeness: number
}

export function FilingsSection({ filings, completeness }: Props) {
  return (
    <SectionCard title="Recent Filings" icon={FileText}>
      {filings.length === 0 ? (
        <p className="text-sm text-gray-400">No filing records found.</p>
      ) : (
        <ul className="space-y-2">
          {filings.map((f, i) => (
            <li
              key={i}
              className={`flex items-start justify-between gap-3 rounded-lg px-3 py-2.5 ${f.status === 'overdue' ? 'bg-red-50 border border-red-100' : 'bg-gray-50'}`}
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-800">{f.type}</p>
                {f.description && <p className="text-xs text-gray-500 mt-0.5 truncate">{f.description}</p>}
              </div>
              <div className="flex flex-col items-end shrink-0 gap-1">
                <span className="text-xs text-gray-400">{f.date}</span>
                <span className={`text-xs font-medium capitalize ${f.status === 'overdue' ? 'text-red-600' : f.status === 'filed' ? 'text-green-600' : 'text-gray-400'}`}>
                  {f.status}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 pt-4 border-t border-gray-100">
        <CompletenessBar score={completeness} label="Filings" />
      </div>
    </SectionCard>
  )
}
