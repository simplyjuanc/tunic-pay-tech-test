import type { Meta } from '@tunic/models'
import { CompletenessBar } from '../ui/CompletenessBar'

interface Props {
  meta: Meta
}

export function CompletenessOverview({ meta }: Props) {
  const { completeness_score, completeness_by_block: blocks } = meta
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
      <h3 className="text-sm font-semibold text-gray-700 mb-3">
        Overall completeness — {Math.round(completeness_score * 100)}%
      </h3>
      <div className="space-y-2">
        <CompletenessBar score={blocks.company_identity} label="Identity" />
        <CompletenessBar score={blocks.directors} label="Directors" />
        <CompletenessBar score={blocks.filings} label="Filings" />
        <CompletenessBar score={blocks.insolvency} label="Insolvency" />
        <CompletenessBar score={blocks.adverse_media} label="Adverse media" />
      </div>
    </div>
  )
}
