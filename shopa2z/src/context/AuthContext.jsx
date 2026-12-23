import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { authService } from '@/services'
import { db } from '@/services/mockDb'
import { USE_MOCK } from '@/services/apiClient'

const Ctx = createContext(null)
const KEY = 'shopa2z:session'
const stored = () => { try { return localStorage.getItem(KEY) || sessionStorage.getItem(KEY) } catch { return null } }

// Single-flight guard so React 19 StrictMode double-mounts never send two
// concurrent /auth/refresh calls with the same cookie (which would trip reuse detection).
let sessionRestorePromise = null

function restoreLiveSession() {
  if (!sessionRestorePromise) {
    sessionRestorePromise = authService.me()
      .catch(async (err) => {
        if (err?.status === 401) {
          return authService.refresh()
        }
        throw err
      })
      .finally(() => { sessionRestorePromise = null })
  }
  return sessionRestorePromise
}

export function AuthProvider({ children }) {
  // In demo mode the session can be read straight away, so there is no flash of "logged out".
  // In real API mode (USE_MOCK=false), auth lives strictly in httpOnly cookies — never localStorage/sessionStorage.
  const [user, setUser] = useState(() => {
    if (!USE_MOCK) return null
    const u = db.find('users', stored())
    return u && u.status !== 'Suspended' ? u : null
  })
  const [ready, setReady] = useState(USE_MOCK)

  useEffect(() => {
    if (USE_MOCK) return undefined
    let active = true
    restoreLiveSession()
      .then((u) => { if (active) setUser(u) })
      .catch(() => { if (active) setUser(null) })
      .finally(() => { if (active) setReady(true) })
    return () => { active = false }
  }, [])

  // Pick up role or status changes made elsewhere in demo mode (e.g. an approved farmer application).
  const id = user?.id
  useEffect(() => {
    if (!USE_MOCK) return undefined
    return db.subscribe((name) => {
      if (name !== 'users' || !id) return
      const u = db.find('users', id)
      setUser(u && u.status !== 'Suspended' ? { ...u } : null)
    })
  }, [id])

  const begin = useCallback((u, remember = true) => {
    if (USE_MOCK) {
      sessionStorage.removeItem(KEY)
      localStorage.removeItem(KEY)
      ;(remember ? localStorage : sessionStorage).setItem(KEY, u.id)
    }
    setUser(u)
    return u
  }, [])

  const value = useMemo(() => ({
    user, ready,
    login: async ({ identifier, password, remember }) => begin(await authService.login({ identifier, password }), remember),
    register: async (data) => begin(await authService.register(data)),
    updateProfile: async (patch) => setUser(await authService.updateProfile(user.id, patch)),
    logout: async () => {
      try {
        await authService.logout()
      } finally {
        if (USE_MOCK) {
          sessionStorage.removeItem(KEY)
          localStorage.removeItem(KEY)
        }
        setUser(null)
      }
    },
  }), [user, ready, begin])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
export const useAuth = () => useContext(Ctx)
