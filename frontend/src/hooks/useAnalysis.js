import { useCallback, useEffect, useRef, useState } from 'react'
import { analyzeFile, checkHealth, detectModality, exampleResult } from '../services/api.js'

const START_STEPS = {
  video: { upload: 'running', video: 'waiting', audio: 'waiting', fusion: 'waiting' },
  audio: { upload: 'running', audio: 'waiting', fusion: 'waiting' },
  image: { upload: 'running', image: 'waiting', fusion: 'waiting' },
}

// Sends a file to the backends and keeps track of loading / steps / result / error
export function useAnalysis() {
  const [status, setStatus] = useState('idle') // idle | loading | done | error
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [steps, setSteps] = useState({})
  const runId = useRef(0)

  const run = useCallback(async (file) => {
    const id = ++runId.current
    const modality = detectModality(file)
    setStatus('loading')
    setError(null)
    setResult(null)
    setSteps({ ...(START_STEPS[modality] || {}) })
    const onStep = (name, state) => {
      if (id !== runId.current) return
      setSteps((s) => ({ ...s, upload: 'done', [name]: state }))
    }
    try {
      const r = await analyzeFile(file, onStep)
      if (id !== runId.current) return null
      setSteps((s) => ({ ...s, fusion: 'done' }))
      setResult(r)
      setStatus('done')
      return r
    } catch (e) {
      if (id !== runId.current) return null
      setError({ key: e.key || '', vars: e.vars || {}, text: e.message || String(e) })
      setStatus('error')
      return null
    }
  }, [])

  const show = useCallback((r) => {
    runId.current++
    setError(null)
    setResult(r)
    setStatus('done')
  }, [])

  const showExample = useCallback(() => show(exampleResult()), [show])

  const reset = useCallback(() => {
    runId.current++
    setStatus('idle')
    setResult(null)
    setError(null)
    setSteps({})
  }, [])

  return { status, result, error, steps, run, show, showExample, reset }
}

// Checks every 15 seconds which backends are online: { video: {...} | null, audio: {...} | null }
export function useApiStatus() {
  const [online, setOnline] = useState(null) // null = checking

  useEffect(() => {
    let alive = true
    const ping = () => checkHealth().then((s) => alive && setOnline(s))
    ping()
    const id = setInterval(ping, 15000)
    return () => {
      alive = false
      clearInterval(id)
    }
  }, [])

  return online
}

// Counts seconds while something runs
export function useElapsed(running) {
  const [elapsed, setElapsed] = useState(0)
  useEffect(() => {
    if (!running) return undefined
    const t0 = performance.now()
    const id = setInterval(() => setElapsed((performance.now() - t0) / 1000), 100)
    return () => {
      clearInterval(id)
      setElapsed(0)
    }
  }, [running])
  return elapsed
}
