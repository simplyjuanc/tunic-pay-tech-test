import { CheckCircle2, Clock, Loader2, XCircle } from 'lucide-react'
import type { SourceCompleteEvent } from '@tunic/models'
import { SOURCE_LABELS } from './result/badges'

interface Props {
  stages: SourceCompleteEvent[]
}

const SOURCE_ORDER = ['companies_house', 'insolvency_register', 'web_search']

function SourceRow({ name, event }: { name: string; event?: SourceCompleteEvent }) {
  const label = SOURCE_LABELS[name] ?? name

  let icon: React.ReactNode
  let textColor: string

  if (!event) {
    icon = <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />
    textColor = 'text-gray-500'
  } else if (event.status === 'ok' || event.status === 'no_data') {
    icon = <CheckCircle2 className="w-4 h-4 text-green-500" />
    textColor = 'text-gray-700'
  } else if (event.status === 'error') {
    icon = <XCircle className="w-4 h-4 text-red-500" />
    textColor = 'text-gray-700'
  } else {
    icon = <Clock className="w-4 h-4 text-amber-500" />
    textColor = 'text-gray-700'
  }

  return (
    <div className="flex items-center gap-3 py-2">
      <span className="w-4 h-4 flex-shrink-0">{icon}</span>
      <span className={`text-sm ${textColor}`}>{label}</span>
      {event && (
        <span className="ml-auto text-xs text-gray-400 capitalize">{event.status.replace('_', ' ')}</span>
      )}
    </div>
  )
}

export function LoadingStages({ stages }: Props) {
  const sources: Record<string, SourceCompleteEvent> = Object.fromEntries(stages.map((e) => [e.source, e]))
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
      <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">
        Fetching data
      </h2>
      <div className="divide-y divide-gray-50">
        {SOURCE_ORDER.map((name) => (
          <SourceRow key={name} name={name} event={sources[name]} />
        ))}
      </div>
      <div className="mt-4 pt-4 border-t border-gray-100 flex items-center gap-2 text-sm text-gray-400">
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
        Running AI analysis…
      </div>
    </div>
  )
}
