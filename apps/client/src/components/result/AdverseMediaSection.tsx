import { AlertTriangle } from 'lucide-react'
import type { AdverseMedia } from '@tunic/models'
import { SectionCard } from '../ui/SectionCard'
import { CompletenessBar } from '../ui/CompletenessBar'
import { SENTIMENT_BADGE } from './badges'

interface Props {
  adverseMedia: AdverseMedia | null
  completeness: number
}

export function AdverseMediaSection({ adverseMedia, completeness }: Props) {
  return (
    <SectionCard title="Adverse Media" icon={AlertTriangle}>
      {!adverseMedia ? (
        <p className="text-sm text-gray-400">No adverse media data.</p>
      ) : (
        <>
          <div className="flex items-center gap-3 mb-4">
            <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium capitalize border ${SENTIMENT_BADGE[adverseMedia.overall_sentiment] ?? SENTIMENT_BADGE.neutral}`}>
              {adverseMedia.overall_sentiment} sentiment
            </span>
            {adverseMedia.has_adverse_signals && (
              <span className="inline-flex items-center gap-1 text-xs text-red-600 font-medium">
                <AlertTriangle className="w-3.5 h-3.5" />
                Adverse signals detected
              </span>
            )}
          </div>
          {adverseMedia.mentions.length === 0 ? (
            <p className="text-sm text-gray-400">No mentions found.</p>
          ) : (
            <ul className="space-y-3">
              {adverseMedia.mentions.map((m, i) => (
                <li key={i} className="border border-gray-100 rounded-lg p-3">
                  <a
                    href={m.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-medium text-blue-600 hover:underline line-clamp-1"
                  >
                    {m.headline}
                  </a>
                  <p className="text-xs text-gray-500 mt-1 line-clamp-2">{m.summary}</p>
                  {m.flags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {m.flags.map((f) => (
                        <span key={f} className="inline-flex px-1.5 py-0.5 bg-red-50 text-red-600 rounded text-xs capitalize">
                          {f.replace(/_/g, ' ')}
                        </span>
                      ))}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      <div className="mt-4 pt-4 border-t border-gray-100">
        <CompletenessBar score={completeness} label="Adverse media" />
      </div>
    </SectionCard>
  )
}
