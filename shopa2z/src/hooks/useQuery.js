import { useCallback, useEffect, useRef, useState } from 'react'
import { subscribeLive } from '@/services/adapters'
import { USE_MOCK } from '@/services/apiClient'
import { db } from '@/services/mockDb'

/**
 * Loads data and keeps it fresh.
 * `watch` lists collections: reloads automatically on mockDb changes (demo mode)
 * or live mutation events (live API mode).
 */
export function useQuery(fn, deps = [], watch = []) {
  const [state, setState] = useState({ data: undefined, loading: true, error: null })
  const latest = useRef(fn)
  latest.current = fn
  const ticket = useRef(0)

  const run = useCallback((quiet) => {
    const mine = ++ticket.current
    if (!quiet) setState((s) => ({ ...s, loading: true, error: null }))
    Promise.resolve()
      .then(() => latest.current())
      .then((data) => mine === ticket.current && setState({ data, loading: false, error: null }))
      .catch((error) => mine === ticket.current && setState((s) => ({ ...s, loading: false, error })))
  }, [])

  useEffect(() => { run(false); return () => { ticket.current++ } }, [run, ...deps]) // eslint-disable-line react-hooks/exhaustive-deps
  const key = watch.join()
  useEffect(() => {
    if (!key) return undefined
    const watched = key.split(',')
    const handler = (name) => watched.includes(name) && run(true)
    return USE_MOCK ? db.subscribe(handler) : subscribeLive(handler)
  }, [key, run])

  return { ...state, reload: () => run(false) }
}
