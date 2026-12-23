import { ShieldAlert } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { Modal } from '@/components/common/Modal'
import { DemoNote, ErrorNote } from '@/components/common/ui'
import { Checkbox, PasswordField, TextField } from '@/components/forms/Fields'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { DEMO_PASSWORD, demoAccounts } from '@/data/users'
import { useForm } from '@/hooks/useForm'
import { usePageTitle } from '@/hooks/usePageTitle'
import { USE_MOCK } from '@/services/apiClient'
import { ROLES } from '@/utils/roles'
import { emailOrPhone, required } from '@/utils/validate'

const Google = () => <svg viewBox="0 0 24 24" className="size-5" aria-hidden><path fill="#4285F4" d="M23 12.300c0-.8-.1-1.600-.2-2.300H12v4.500h6.200a5.300 5.300 0 0 1-2.300 3.500v2.900h3.700c2.200-2 3.400-5 3.400-8.600Z" /><path fill="#34A853" d="M12 23.500c3.100 0 5.700-1 7.600-2.800l-3.700-2.900c-1 .7-2.300 1.100-3.900 1.100-3 0-5.500-2-6.400-4.700H1.800v3a11.500 11.500 0 0 0 10.200 6.300Z" /><path fill="#FBBC05" d="M5.600 14.200a6.900 6.900 0 0 1 0-4.400v-3H1.800a11.500 11.500 0 0 0 0 10.400l3.800-3Z" /><path fill="#EA4335" d="M12 5.100c1.700 0 3.200.6 4.400 1.700l3.300-3.300A11.500 11.500 0 0 0 1.800 6.800l3.800 3C6.500 7.100 9 5.100 12 5.100Z" /></svg>

export default function LoginPage() {
  usePageTitle('Log in')
  const { login, user } = useAuth()
  const toast = useToast()
  const go = useNavigate()
  const from = useLocation().state?.from
  const [google, setGoogle] = useState(false)
  const f = useForm({ identifier: '', password: '', remember: true }, { identifier: emailOrPhone, password: required('your password') })

  const enter = async (v) => {
    const u = await login(v)
    toast.success(`Welcome, ${u.name.split(' ')[0]}`)
    go(from ?? (u.role === 'customer' ? '/' : ROLES[u.role].home), { replace: true })
  }
  if (user && !f.busy) return <Navigate to={from ?? (user.role === 'customer' ? '/' : ROLES[user.role].home)} replace />
  return (
    <>
      <h1 className="text-[28px]">Welcome to ShopA2Z</h1>
      <p className="mt-1 mb-6 text-sub">{from ? 'Log in to continue.' : 'Log in to shop, sell and track your orders.'}</p>
      <form onSubmit={f.submit(enter)} noValidate className="space-y-4">
        <TextField label="Mobile number or email" autoComplete="username" autoFocus {...f.field('identifier')} />
        <PasswordField label="Password" autoComplete="current-password" {...f.field('password')} />
        <div className="flex flex-wrap items-center justify-between gap-2"><Checkbox label="Remember me" {...f.field('remember')} /><Link to="/forgot-password" className="text-sm font-bold text-fresh hover:underline">Forgot password?</Link></div>
        <ErrorNote>{f.formError}</ErrorNote>
        <Button type="submit" size="lg" full busy={f.busy}>Log in</Button>
      </form>
      {USE_MOCK && (
        <>
          <div className="my-5 flex items-center gap-3 text-sm text-sub"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div>
          <Button variant="outline" full onClick={() => setGoogle(true)}><Google />Continue with Google (demo)</Button>
        </>
      )}
      <p className="mt-5 text-center">New to ShopA2Z? <Link to="/register" className="font-bold text-fresh hover:underline">Create account</Link></p>
      {USE_MOCK && (
        <details className="mt-5 rounded-xl border border-[#f0dc9b] bg-[#fff9e6] p-4" open>
          <summary className="text-sm font-bold text-[#594000]">Try a demo account</summary>
          <div className="mt-3 grid grid-cols-2 gap-2">{demoAccounts.map((a) => <button key={a.role} disabled={f.busy} onClick={() => f.setValues({ identifier: a.email, password: DEMO_PASSWORD, remember: true })} className="min-h-10 rounded-lg border border-[#e3cc82] bg-white px-2 text-sm font-bold hover:border-brand">{ROLES[a.role].label}</button>)}</div>
          <p className="mt-2.5 text-[13px] text-[#594000]">Pick a role to fill in the form, then press Log in. Demo login is for testing only and is not secure.</p>
        </details>
      )}
      {USE_MOCK && (
        <Modal open={google} onClose={() => setGoogle(false)} title="Google login is not set up yet">
          <DemoNote><ShieldAlert className="hidden" />This button needs a Google client ID and a backend. For now it can open the sample customer account.</DemoNote>
          <div className="mt-5 flex justify-end gap-3"><Button variant="outline" onClick={() => setGoogle(false)}>Close</Button><Button onClick={() => { setGoogle(false); enter({ identifier: demoAccounts[0].email, password: DEMO_PASSWORD, remember: false }).catch((e) => toast.error(e.message)) }}>Use sample customer</Button></div>
        </Modal>
      )}
    </>
  )
}
