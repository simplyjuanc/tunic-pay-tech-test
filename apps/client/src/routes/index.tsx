import { createFileRoute } from '@tanstack/react-router'
import type { CompanyCandidate } from '@tunic/models'
import { SearchForm } from '#/components/SearchForm'
import { AssessmentView } from '#/components/AssessmentView'
import { useAssessment } from '#/hooks/useAssessment'

export const Route = createFileRoute('/')({ component: Home })

function Home() {
  const { state, assess, reset } = useAssessment()

  const handleSelect = (candidate: CompanyCandidate) =>
    assess({ company_name: candidate.company_name, registration_number: candidate.registration_number, jurisdiction: 'GB' })

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Company Risk Assessment</h1>
          <p className="text-gray-500 mt-1">Search for a UK company to run a full risk assessment.</p>
        </div>

        {(state.status === 'idle' || state.status === 'error') && (
          <>
            <SearchForm onSelect={handleSelect} />
            {state.status === 'error' && (
              <p className="mt-4 text-sm text-red-600">{state.message}</p>
            )}
          </>
        )}

        {(state.status === 'loading' || state.status === 'done') && (
          <AssessmentView state={state} onReset={reset} />
        )}
      </div>
    </main>
  )
}
