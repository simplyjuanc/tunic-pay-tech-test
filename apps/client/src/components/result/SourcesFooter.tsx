import type { DataSourceMeta } from '@tunic/models'
import { SOURCE_LABELS, SOURCE_STATUS_BADGE } from './badges'

interface Props {
  sources: DataSourceMeta[]
}

export function SourcesFooter({ sources }: Props) {
  return (
    <div className="flex flex-wrap gap-2 py-2">
      {sources.map((s) => (
        <span
          key={s.name}
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${SOURCE_STATUS_BADGE[s.status] ?? 'bg-gray-100 text-gray-600'}`}
        >
          {SOURCE_LABELS[s.name] ?? s.name}
          <span className="opacity-60 capitalize">{s.status.replace('_', ' ')}</span>
        </span>
      ))}
    </div>
  )
}
