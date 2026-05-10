import { Users } from 'lucide-react'
import type { Director } from '@tunic/models'
import { SectionCard } from '../ui/SectionCard'
import { CompletenessBar } from '../ui/CompletenessBar'

interface Props {
  directors: Director[]
  completeness: number
}

export function DirectorsSection({ directors, completeness }: Props) {
  return (
    <SectionCard title="Directors" icon={Users}>
      {directors.length === 0 ? (
        <p className="text-sm text-gray-400">No director records found.</p>
      ) : (
        <div className="overflow-x-auto -mx-5">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left text-xs font-medium text-gray-400 px-5 pb-2">Name</th>
                <th className="text-left text-xs font-medium text-gray-400 px-3 pb-2">Role</th>
                <th className="text-left text-xs font-medium text-gray-400 px-3 pb-2">Nationality</th>
                <th className="text-left text-xs font-medium text-gray-400 px-3 pb-2">Appointed</th>
                <th className="text-left text-xs font-medium text-gray-400 px-5 pb-2">Resigned</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {directors.map((d, i) => {
                const resigned = !!d.resigned_on
                return (
                  <tr key={i} className={resigned ? 'opacity-50' : ''}>
                    <td className="px-5 py-2.5 font-medium text-gray-900">{d.name}</td>
                    <td className="px-3 py-2.5 text-gray-600">{d.role}</td>
                    <td className="px-3 py-2.5 text-gray-600">{d.nationality ?? '—'}</td>
                    <td className="px-3 py-2.5 text-gray-600">{d.appointed_on ?? '—'}</td>
                    <td className="px-5 py-2.5 text-gray-400">
                      {d.resigned_on ?? <span className="text-green-600 text-xs font-medium">Active</span>}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      <div className="mt-4 pt-4 border-t border-gray-100">
        <CompletenessBar score={completeness} label="Directors" />
      </div>
    </SectionCard>
  )
}
