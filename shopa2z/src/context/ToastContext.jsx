import { CircleAlert, CircleCheck, X } from 'lucide-react'
import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

const Ctx = createContext(null)
let seq = 0

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const close = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), [])
  const push = useCallback((type, text, action) => {
    const id = ++seq
    setToasts((t) => [...t.slice(-2), { id, type, text, action }])
    setTimeout(() => close(id), 4500)
  }, [close])
  const value = useMemo(() => ({ success: (t, a) => push('success', t, a), error: (t, a) => push('error', t, a) }), [push])
  return (
    <Ctx.Provider value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-20 z-[80] flex flex-col items-center gap-2 lg:bottom-6">
        {toasts.map((t) => (
          <div key={t.id} className="pointer-events-auto flex w-full max-w-md animate-pop items-center gap-3 rounded-xl bg-forest px-4 py-3 text-sm font-medium text-white shadow-lift">
            {t.type === 'success' ? <CircleCheck className="size-5 shrink-0 text-gold" /> : <CircleAlert className="size-5 shrink-0 text-[#ff9c9c]" />}
            <span className="flex-1">{t.text}</span>
            {t.action && <Link to={t.action.to} onClick={() => close(t.id)} className="shrink-0 font-bold text-gold hover:underline">{t.action.label}</Link>}
            <button onClick={() => close(t.id)} aria-label="Dismiss" className="shrink-0 rounded p-1 text-white/70 hover:text-white"><X className="size-4" /></button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  )
}
export const useToast = () => useContext(Ctx)
