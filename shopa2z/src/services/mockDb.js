import { seeds } from '@/data'

/** A tiny localStorage-backed store standing in for MongoDB during the demo. */
const PREFIX = 'shopa2z:v1:'
const cache = {}
const listeners = new Set()

const readStored = (name) => {
  try {
    const raw = localStorage.getItem(PREFIX + name)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function rows(name) {
  if (!cache[name]) cache[name] = readStored(name) ?? structuredClone(seeds[name] ?? [])
  return cache[name]
}

function save(name, next) {
  try {
    localStorage.setItem(PREFIX + name, JSON.stringify(next))
  } catch {
    throw new Error('This browser is out of demo storage. Use a smaller photo, or reset the demo data from the footer.')
  }
  cache[name] = next
  listeners.forEach((fn) => fn(name))
}

export const db = {
  all: rows,
  find: (name, id) => rows(name).find((r) => r.id === id),
  insert(name, row) {
    save(name, [row, ...rows(name)])
    return row
  },
  update(name, id, patch) {
    let updated
    save(name, rows(name).map((r) => (r.id === id ? (updated = { ...r, ...(typeof patch === 'function' ? patch(r) : patch) }) : r)))
    if (!updated) throw new Error('This record no longer exists')
    return updated
  },
  remove(name, id) {
    save(name, rows(name).filter((r) => r.id !== id))
    return { id }
  },
  subscribe(fn) {
    listeners.add(fn)
    return () => listeners.delete(fn)
  },
  reset() {
    Object.keys(localStorage).filter((k) => k.startsWith('shopa2z:')).forEach((k) => localStorage.removeItem(k))
    Object.keys(sessionStorage).filter((k) => k.startsWith('shopa2z:')).forEach((k) => sessionStorage.removeItem(k))
  },
}

// Keep several open tabs in step (for example admin in one, customer in another).
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (!e.key?.startsWith(PREFIX)) return
    const name = e.key.slice(PREFIX.length)
    delete cache[name]
    listeners.forEach((fn) => fn(name))
  })
}

export const newId = (prefix) => `${prefix}-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 1296).toString(36).toUpperCase().padStart(2, '0')}`
export const now = () => new Date().toISOString()
