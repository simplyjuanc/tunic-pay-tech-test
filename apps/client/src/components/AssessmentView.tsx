import type { CompanyRiskAssessment, SourceCompleteEvent } from '@tunic/models'
import { LoadingStages } from './LoadingStages'
import { ResultCard } from './ResultCard'

interface Props {
  phase: 'loading' | 'done'
  sources: Record<string, SourceCompleteEvent>
  result?: CompanyRiskAssessment
  onReset: () => void
}

export function AssessmentView({ phase, sources, result, onReset }: Props) {
  if (phase === 'loading') {
    return <LoadingStages sources={sources} />
  }
  if (phase === 'done' && result) {
    return <ResultCard assessment={result} onReset={onReset} />
  }
  return null
}
