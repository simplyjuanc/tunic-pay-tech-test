import type { CompanyRiskAssessment } from '@tunic/models'
import { RiskHeader } from './result/RiskHeader'
import { CompanyIdentitySection } from './result/CompanyIdentitySection'
import { DirectorsSection } from './result/DirectorsSection'
import { FilingsSection } from './result/FilingsSection'
import { InsolvencySection } from './result/InsolvencySection'
import { AdverseMediaSection } from './result/AdverseMediaSection'
import { CompletenessOverview } from './result/CompletenessOverview'
import { SourcesFooter } from './result/SourcesFooter'

interface Props {
  assessment: CompanyRiskAssessment
  onReset: () => void
}

export function ResultCard({ assessment, onReset }: Props) {
  const { profile, risk, meta } = assessment
  const { company, directors, recent_filings, insolvency, adverse_media } = profile
  const b = meta.completeness_by_block

  return (
    <div className="space-y-4">
      <RiskHeader company={company} risk={risk} onReset={onReset} />
      <CompanyIdentitySection company={company} completeness={b.company_identity} />
      <DirectorsSection directors={directors} completeness={b.directors} />
      <FilingsSection filings={recent_filings} completeness={b.filings} />
      <InsolvencySection insolvency={insolvency} completeness={b.insolvency} />
      <AdverseMediaSection adverseMedia={adverse_media} completeness={b.adverse_media} />
      <CompletenessOverview meta={meta} />
      <SourcesFooter sources={meta.sources} />
    </div>
  )
}
