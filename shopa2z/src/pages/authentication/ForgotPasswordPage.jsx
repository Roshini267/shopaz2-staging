import { Link, useNavigate } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { ErrorNote } from '@/components/common/ui'
import { TextField } from '@/components/forms/Fields'
import { useForm } from '@/hooks/useForm'
import { usePageTitle } from '@/hooks/usePageTitle'
import { authService } from '@/services'
import { emailOrPhone } from '@/utils/validate'

export default function ForgotPasswordPage() {
  usePageTitle('Forgot password')
  const go = useNavigate()
  const f = useForm({ identifier: '' }, { identifier: emailOrPhone })
  return (
    <>
      <h1 className="text-[28px]">Forgot your password?</h1><p className="mt-1 mb-6 text-sub">Enter your details and we will send a one-time code.</p>
      <form noValidate className="space-y-4" onSubmit={f.submit(async (v) => { await authService.requestOtp(v.identifier); go('/verify-otp', { state: { identifier: v.identifier } }) })}>
        <TextField label="Mobile number or email" autoComplete="username" autoFocus {...f.field('identifier')} /><ErrorNote>{f.formError}</ErrorNote>
        <Button type="submit" size="lg" full busy={f.busy}>Send code</Button>
      </form>
      <p className="mt-5 text-center"><Link to="/login" className="font-bold text-fresh hover:underline">Back to login</Link></p>
    </>
  )
}
