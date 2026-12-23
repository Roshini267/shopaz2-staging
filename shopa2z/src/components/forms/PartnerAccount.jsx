import { CircleCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { useAuth } from '@/context/AuthContext'
import { email, password } from '@/utils/validate'
import { PasswordField, TextField } from './Fields'

/** Login fields shown only when a guest applies to sell. */
export function usePartnerAccount() {
  const { user, register } = useAuth()
  return {
    user,
    initial: { email: user?.email ?? '', password: '' },
    rules: user ? {} : { email, password },
    ensure: async (v) => user ?? register({ name: v.name, email: v.email, phone: v.phone, password: v.password }),
  }
}
export function PartnerAccountFields({ f }) {
  const { user } = useAuth()
  if (user) return <p className="rounded-xl bg-[#e2f3e7] px-4 py-3 text-sm sm:col-span-2">Applying as <b>{user.name}</b> ({user.email})</p>
  return <><TextField label="Email" type="email" autoComplete="email" {...f.field('email')} /><PasswordField label="Create a password" autoComplete="new-password" hint="At least 8 characters with a letter and a number" {...f.field('password')} /><p className="text-sm sm:col-span-2">Already have an account? <Link to="/login" className="font-bold text-fresh underline">Log in first</Link></p></>
}
export const ApplicationSent = ({ app, what }) => (
  <div className="card mx-auto max-w-xl p-8 text-center"><span className="mx-auto mb-4 grid size-20 place-items-center rounded-full bg-[#e2f3e7] text-fresh"><CircleCheck className="size-11" /></span><h2 className="text-2xl">Application received</h2><p className="mt-2 text-sub">Reference <b className="num text-ink">{app.id}</b>. Once an admin approves it, your {what} dashboard opens and you will get a notification.</p><p className="mt-4 rounded-xl bg-[#fff9e6] p-3 text-sm text-[#594000]">Demo tip: log in as Admin, open Verification and approve this application.</p><div className="mt-6 flex flex-wrap justify-center gap-3"><Button to="/account?tab=notifications">View notifications</Button><Button to="/" variant="outline">Go to homepage</Button></div></div>
)
