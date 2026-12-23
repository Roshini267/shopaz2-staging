import { useEffect, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { DemoNote, ErrorNote } from '@/components/common/ui'
import { usePageTitle } from '@/hooks/usePageTitle'
import { DEMO_OTP, authService } from '@/services'

export default function OtpPage() {
  usePageTitle('Enter code')
  const id = useLocation().state?.identifier
  const go = useNavigate()
  const [digits, setDigits] = useState(Array(6).fill(''))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [wait, setWait] = useState(30)
  const boxes = useRef([])
  useEffect(() => { if (!wait) return; const t = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(t) }, [wait])
  if (!id) return <Navigate to="/forgot-password" replace />

  const type = (i, raw) => {
    const text = raw.replace(/\D/g, '')
    setError('')
    setDigits((d) => { const n = [...d]; if (!text) n[i] = ''; [...text].slice(0, 6 - i).forEach((c, k) => { n[i + k] = c }); return n })
    if (text) boxes.current[Math.min(5, i + text.length)]?.focus()
  }
  const submit = async (e) => {
    e.preventDefault()
    const code = digits.join('')
    if (code.length < 6) return setError('Enter all 6 digits')
    setBusy(true)
    try { await authService.verifyOtp(id, code); go('/reset-password', { replace: true, state: { identifier: id, verified: true } }) } catch (x) { setError(x.message) } finally { setBusy(false) }
  }
  return (
    <>
      <h1 className="text-[28px]">Enter the 6-digit code</h1><p className="mt-1 mb-6 text-sub">For {id}</p>
      <form onSubmit={submit} className="space-y-5">
        <div className="flex justify-between gap-2" role="group" aria-label="One-time code">{digits.map((d, i) => <input key={i} ref={(el) => { boxes.current[i] = el }} value={d} autoFocus={i === 0} onChange={(e) => type(i, d && e.target.value.length === 2 ? e.target.value.replace(d, '') : e.target.value)} onPaste={(e) => { e.preventDefault(); type(0, e.clipboardData.getData('text')) }} onKeyDown={(e) => e.key === 'Backspace' && !d && boxes.current[i - 1]?.focus()} inputMode="numeric" autoComplete={i ? 'off' : 'one-time-code'} aria-label={`Digit ${i + 1}`} className="field num h-14 min-w-0 !px-0 text-center text-2xl font-extrabold" />)}</div>
        <ErrorNote>{error}</ErrorNote>
        <DemoNote>No message is sent in this demo. Use code <b className="num">{DEMO_OTP}</b>.</DemoNote>
        <Button type="submit" size="lg" full busy={busy}>Verify code</Button>
      </form>
      <p className="mt-5 text-center text-sub">{wait ? `Request a new code in ${wait}s` : <button onClick={() => { setWait(30); setDigits(Array(6).fill('')); boxes.current[0].focus() }} className="font-bold text-fresh hover:underline">Send a new code</button>}</p>
    </>
  )
}
