import axios from 'axios'

/**
 * The one place that decides between demo data and a real backend.
 * Every service calls `call(mockFn, path, options)`. Set VITE_USE_MOCK=false and
 * the same UI talks to VITE_API_BASE_URL using Axios with httpOnly cookies.
 */
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'
const BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1'
const MOCK_DELAY = 160
const CSRF_COOKIE = 'shopez_csrf'
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])
const NO_REFRESH_PATHS = new Set(['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout', '/auth/forgot-password', '/auth/reset-password'])
const NO_CSRF_PREFETCH_PATHS = new Set(['/auth/csrf', '/auth/login', '/auth/register', '/auth/forgot-password', '/auth/reset-password'])

// In-memory CSRF token fallback for cross-origin staging/prod (e.g. Vercel <-> Render)
// where document.cookie cannot read the API domain's shopez_csrf cookie.
// Never persisted to localStorage or sessionStorage.
let memoryCsrfToken = ''
let csrfFetchPromise = null

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

function readCookie(name) {
  if (typeof document === 'undefined') return ''
  const match = document.cookie.split('; ').find((row) => row.startsWith(`${name}=`))
  return match ? decodeURIComponent(match.slice(name.length + 1)) : ''
}

export const api = axios.create({
  baseURL: BASE,
  timeout: 30000, // prevent indefinite hangs on stalled networks or cold starts
  withCredentials: true, // send/receive httpOnly auth cookies; never store tokens in localStorage
  headers: { 'Content-Type': 'application/json' },
})

async function ensureCsrfToken() {
  const token = readCookie(CSRF_COOKIE) || memoryCsrfToken
  if (token) return token
  try {
    csrfFetchPromise = csrfFetchPromise || api.get('/auth/csrf').finally(() => { csrfFetchPromise = null })
    const res = await csrfFetchPromise
    if (res.data?.csrfToken) memoryCsrfToken = res.data.csrfToken
  } catch {
    // Let backend enforce CSRF cleanly if token cannot be retrieved
  }
  return readCookie(CSRF_COOKIE) || memoryCsrfToken
}

api.interceptors.request.use(async (config) => {
  const method = (config.method || 'GET').toUpperCase()
  if (!SAFE_METHODS.has(method)) {
    let csrf = readCookie(CSRF_COOKIE) || memoryCsrfToken
    if (!csrf && !USE_MOCK && !NO_CSRF_PREFETCH_PATHS.has(config.url)) {
      csrf = await ensureCsrfToken()
    }
    if (csrf) config.headers['X-CSRF-Token'] = csrf
  }
  return config
})

let refreshing = null
api.interceptors.response.use(
  (res) => {
    if (res.data?.csrfToken) {
      memoryCsrfToken = res.data.csrfToken
    } else if (res.config?.url === '/auth/logout') {
      memoryCsrfToken = ''
    }
    return res
  },
  async (err) => {
    const orig = err.config
    const status = err.response?.status
    const message = err.response?.data?.message || ''
    const canRetry = orig && !orig._retried && !NO_REFRESH_PATHS.has(orig.url) && status === 401 && /expired/i.test(message)
    if (canRetry) {
      orig._retried = true
      try {
        refreshing = refreshing || api.post('/auth/refresh').finally(() => { refreshing = null })
        await refreshing
        return api(orig)
      } catch {
        // Fall through and reject with original/refresh error
      }
    }
    return Promise.reject(err)
  },
)

export async function http(path, { method = 'GET', body, params, headers } = {}) {
  try {
    const cleanParams = Object.fromEntries(
      Object.entries(params ?? {}).filter(([, v]) => v !== undefined && v !== null && v !== ''),
    )
    const res = await api.request({ url: path, method, data: body, params: cleanParams, ...(headers ? { headers } : {}) })
    return res.data
  } catch (err) {
    if (!err.response) {
      throw new ApiError('We could not reach the server. Check your connection and try again.', 0)
    }
    throw new ApiError(err.response.data?.message || 'Something went wrong. Please try again.', err.response.status)
  }
}

export async function call(mockFn, path, options) {
  if (!USE_MOCK) return http(path, options)
  await new Promise((r) => setTimeout(r, MOCK_DELAY))
  return structuredClone(mockFn())
}
