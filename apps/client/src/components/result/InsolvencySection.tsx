import { AlertTriangle } from 'lucide-react'
import type { InsolvencyRecord } from '@tunic/models'
import { SectionCard } from '../ui/SectionCard'
import { CompletenessBar } from '../ui/CompletenessBar'

interface Props {
  insolvency: InsolvencyRecord | null
  completeness: number
}

export function InsolvencySection({ insolvency, completeness }: Props) {
  return (
    <SectionCard title="Insolvency" icon={AlertTriangle}>
      {!insolvency ? (
        <p className="text-sm text-gray-400">No insolvency data available.</p>
      ) : insolvency.has_insolvency_history ? (
        <div className="space-y-3">
          <p className="text-sm font-medium text-red-600 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4" />
            Insolvency history on record
          </p>
          {insolvency.cases.map((c, i) => (
            <div key={i} className="bg-red-50 border border-red-100 rounded-lg px-4 py-3 text-sm">
              <p className="font-medium text-gray-800">{c.type}</p>
              {c.date && <p className="text-xs text-gray-500 mt-0.5">{c.date}</p>}
              {c.practitioners.length > 0 && (
                <p className="text-xs text-gray-500 mt-1">Practitioners: {c.practitioners.join(', ')}</p>
              )}
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-green-700 font-medium flex items-center gap-1.5">
          <span className="inline-block w-2 h-2 bg-green-400 rounded-full" />
          No insolvency history
        </p>
      )}
      <div className="mt-4 pt-4 border-t border-gray-100">
        <CompletenessBar score={completeness} label="Insolvency" />
      </div>
    </SectionCard>
  )
}
