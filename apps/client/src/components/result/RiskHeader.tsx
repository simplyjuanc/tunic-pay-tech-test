import { RefreshCw } from 'lucide-react'
import type { RiskAssessment } from '@tunic/models'
import type { Company } from '@tunic/models'
import { RISK_STYLES, SEVERITY_BADGE } from './badges'

interface Props {
  company: Company
  risk: RiskAssessment
  onReset: () => void
}

export function RiskHeader({ company, risk, onReset }: Props) {
  const riskStyle = RISK_STYLES[risk.level]
  const RiskIcon = riskStyle.icon

  return (
    <div className={`border rounded-xl p-6 ${riskStyle.header}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-xl font-bold text-gray-900 truncate">{company.name}</h2>
          <p className="text-sm text-gray-500 mt-0.5">
            {company.registration_number} · {company.jurisdiction.toUpperCase()}
          </p>
        </div>
        <button
          onClick={onReset}
          className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-700 border border-gray-300 bg-white rounded-lg px-3 py-1.5 transition-colors shrink-0"
        >
          <RefreshCw className="w-3 h-3" />
          New Assessment
        </button>
      </div>
      <div className="flex items-center gap-3 mt-4">
        <RiskIcon className="w-8 h-8 opacity-70" />
        <div>
          <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold border capitalize ${riskStyle.badge}`}>
            {risk.level} risk
          </span>
          <p className="text-xs text-gray-500 mt-1">Score: {risk.score}/100</p>
        </div>
      </div>
      {risk.factors.length > 0 ? (
        <div className="mt-4 space-y-1.5">
          {risk.factors.map((f) => (
            <div key={f.id} className="flex items-center gap-2">
              <span className={`inline-flex px-2 py-0.5 rounded text-xs font-medium capitalize ${SEVERITY_BADGE[f.severity]}`}>
                {f.severity}
              </span>
              <span className="text-sm text-gray-700">{f.label}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-4 text-sm text-gray-500">No risk factors identified.</p>
      )}
    </div>
  )
}
