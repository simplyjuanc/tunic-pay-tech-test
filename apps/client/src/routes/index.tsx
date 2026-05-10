import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import type { CompanyCandidate, CompanyRiskAssessment, SourceCompleteEvent } from '@tunic/models'
import { SearchForm } from '#/components/SearchForm'
import { AssessmentView } from '#/components/AssessmentView'

type Phase = 'idle' | 'loading' | 'done' | 'error'

export const Route = createFileRoute('/')({ component: Home })

function Home() {
  const [phase, setPhase] = useState<Phase>('idle')
  const [sources, setSources] = useState<Record<string, SourceCompleteEvent>>({})
  const [result, setResult] = useState<CompanyRiskAssessment | undefined>(undefined)
  const [errorMsg, setErrorMsg] = useState('')

  const handleSelect = async (candidate: CompanyCandidate) => {
    setPhase('loading')
    setSources({})
    setResult(undefined)
    setErrorMsg('')

    try {
      const res = await fetch('/api/v1/assess', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_name: candidate.company_name,
          registration_number: candidate.registration_number,
          jurisdiction: 'GB',
        }),
      })

      if (!res.ok || !res.body) {
        setPhase('error')
        setErrorMsg('Assessment failed. Please try again.')
        return
      }

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { value, done } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          try {
            const event = JSON.parse(line.slice(6))
            if (event.type === 'source_complete') {
              setSources((prev) => ({ ...prev, [event.source]: event as SourceCompleteEvent }))
            } else if (event.type === 'result') {
              setResult(event.data as CompanyRiskAssessment)
              setPhase('done')
            }
          } catch {
            // malformed event line — skip
          }
        }
      }
    } catch {
      setPhase('error')
      setErrorMsg('Connection lost. Please try again.')
    }
  }

  const reset = () => {
    setPhase('idle')
    setSources({})
    setResult(undefined)
    setErrorMsg('')
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Company Risk Assessment</h1>
          <p className="text-gray-500 mt-1">Search for a UK company to run a full risk assessment.</p>
        </div>

        {(phase === 'idle' || phase === 'error') && (
          <>
            <SearchForm onSelect={handleSelect} />
            {phase === 'error' && (
              <p className="mt-4 text-sm text-red-600">{errorMsg}</p>
            )}
          </>
        )}

        {(phase === 'loading' || phase === 'done') && (
          <AssessmentView
            phase={phase as 'loading' | 'done'}
            sources={sources}
            result={result}
            onReset={reset}
          />
        )}
      </div>
    </main>
  )
}
