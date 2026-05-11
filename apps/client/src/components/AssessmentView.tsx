import type { AssessmentState } from '../hooks/useAssessment'
import { LoadingStages } from './LoadingStages'
import { ResultCard } from './ResultCard'

interface Props {
  state: AssessmentState
  onReset: () => void
}

export function AssessmentView({ state, onReset }: Props) {
  if (state.status === 'loading') return <LoadingStages stages={state.stages} />
  if (state.status === 'done') return <ResultCard assessment={state.result} onReset={onReset} />
  return null
}
