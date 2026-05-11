import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import type { AssessmentEvent, CompanyAssessRequest, CompanyRiskAssessment, SourceCompleteEvent } from '@tunic/models'

export type AssessmentState =
  | { status: 'idle' }
  | { status: 'loading'; stages: SourceCompleteEvent[] }
  | { status: 'done'; result: CompanyRiskAssessment; stages: SourceCompleteEvent[] }
  | { status: 'error'; message: string }



export function useAssessment() {
  const [state, setState] = useState<AssessmentState>({ status: 'idle' })
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => () => { abortRef.current?.abort() }, [])

  const assess = useCallback(async (company: CompanyAssessRequest) => {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    console.info('[assessment] starting', { company })
    setState({ status: 'loading', stages: [] })
    try {
      const res = await fetch('/api/v1/assess', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(company),
        signal: controller.signal,
      })
      console.info('[assessment] response received', { status: res.status, ok: res.ok, hasBody: !!res.body })
      if (!res.ok || !res.body) {
        console.error('[assessment] non-ok response or missing body', { status: res.status, ok: res.ok, hasBody: !!res.body })
        setState({ status: 'error', message: 'Assessment failed. Please try again.' })
        return
      }
      await readAssessmentStream(res.body, (event) => {
        console.debug('[assessment] stream event', event)
        applyAssessmentEvent(event, setState)
      })
      console.info('[assessment] stream complete')
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        console.info('[assessment] aborted by user')
        return
      }
      console.error('[assessment] fetch error', { err })
      setState({ status: 'error', message: 'Connection lost. Please try again.' })
    }
  }, [])

  const reset = useCallback(() => {
    abortRef.current?.abort()
    setState({ status: 'idle' })
  }, [])

  return { state, assess, reset }
}


function parseSSELine(line: string): AssessmentEvent | null {
  if (!line.startsWith('data: ')) return null
  try {
    return JSON.parse(line.slice(6)) as AssessmentEvent
  } catch {
    return null
  }
}

function getStages(state: AssessmentState): SourceCompleteEvent[] {
  return state.status === 'loading' || state.status === 'done' ? state.stages : []
}

function appendStage(previousState: AssessmentState, stage: SourceCompleteEvent): AssessmentState {
  return {
    status: 'loading',
    stages: [...getStages(previousState), stage],
  }
}

function finishAssessment(previousState: AssessmentState, result: CompanyRiskAssessment): AssessmentState {
  return {
    status: 'done',
    result,
    stages: getStages(previousState),
  }
}

async function readAssessmentStream(
  body: ReadableStream<Uint8Array>,
  onEvent: (event: AssessmentEvent) => void,
) {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { value, done } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''

    for (const line of lines) {
      const event = parseSSELine(line)
      if (event) onEvent(event)
    }
  }
}

function applyAssessmentEvent(event: AssessmentEvent, setState: Dispatch<SetStateAction<AssessmentState>>) {
  switch (event.type) {
    case 'source_complete':
      setState((previousState) => appendStage(previousState, event))
      return
    case 'error':
      setState({ status: 'error', message: event.message })
      return
    case 'result':
      setState((previousState) => finishAssessment(previousState, event.data))
      return
    case 'done':
      return
  }
}
