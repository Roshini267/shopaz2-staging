import { useEffect, useState } from 'react'

export const readJson = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback
  } catch {
    return fallback
  }
}

/** useState that survives a refresh. */
export function useStored(key, fallback) {
  const [value, setValue] = useState(() => readJson(key, fallback))
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* storage full or blocked: keep in memory */ }
  }, [key, value])
  return [value, setValue]
}
