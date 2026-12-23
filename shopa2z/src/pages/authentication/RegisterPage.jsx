import { Link, useNavigate } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { DemoNote, ErrorNote } from '@/components/common/ui'
import { Checkbox, PasswordField, TextField } from '@/components/forms/Fields'
import { useAuth } from '@/context/AuthContext'
import { useForm } from '@/hooks/useForm'
import { usePageTitle } from '@/hooks/usePageTitle'
import { USE_MOCK } from '@/services/apiClient'
import { email, password, phone, required } from '@/utils/validate'

export default function RegisterPage() {
  usePageTitle('Create account')
  const { register } = useAuth()
  const go = useNavigate()
  const f = useForm({ name: '', email: '', phone: '', password: '', confirm: '', terms: false }, {
    name: required('your full name'), email, phone, password,
    confirm: (v, all) => (v && v === all.password ? '' : 'Both passwords must match'), terms: (v) => (v ? '' : 'Accept the terms to continue'),
  })
  return (
    <>
      <h1 className="text-[28px]">Create your account</h1><p className="mt-1 mb-6 text-sub">One account for shopping, selling and bookings.</p>
      <form noValidate className="space-y-4" onSubmit={f.submit(async (v) => { await register(v); go('/registration-success', { replace: true }) })}>
        <TextField label="Full name" autoComplete="name" {...f.field('name')} /><TextField label="Email" type="email" autoComplete="email" {...f.field('email')} /><TextField label="Mobile number" inputMode="numeric" maxLength={10} autoComplete="tel-national" {...f.field('phone')} />
        <PasswordField label="Password" autoComplete="new-password" hint="At least 8 characters with a letter and a number" {...f.field('password')} /><PasswordField label="Confirm password" autoComplete="new-password" {...f.field('confirm')} />
        <Checkbox label={<>I accept the <Link to="/terms" className="font-bold text-fresh underline">terms</Link> and <Link to="/privacy" className="font-bold text-fresh underline">privacy policy</Link></>} {...f.field('terms')} />
        {USE_MOCK && <DemoNote>Demo accounts stay in this browser. Do not use a password you use elsewhere.</DemoNote>}
        <ErrorNote>{f.formError}</ErrorNote>
        <Button type="submit" size="lg" full busy={f.busy}>Register</Button>
      </form>
      <p className="mt-5 text-center">Already have an account? <Link to="/login" className="font-bold text-fresh hover:underline">Log in</Link></p>
    </>
  )
}
