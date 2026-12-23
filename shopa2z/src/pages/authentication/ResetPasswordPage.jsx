import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { ErrorNote } from '@/components/common/ui'
import { PasswordField } from '@/components/forms/Fields'
import { useToast } from '@/context/ToastContext'
import { useForm } from '@/hooks/useForm'
import { usePageTitle } from '@/hooks/usePageTitle'
import { authService } from '@/services'
import { password } from '@/utils/validate'

export default function ResetPasswordPage() {
  usePageTitle('Reset password')
  const state = useLocation().state
  const go = useNavigate()
  const toast = useToast()
  const f = useForm({ password: '', confirm: '' }, { password, confirm: (v, all) => (v && v === all.password ? '' : 'Both passwords must match') })
  if (!state?.verified) return <Navigate to="/forgot-password" replace />
  return (
    <>
      <h1 className="text-[28px]">Choose a new password</h1><p className="mt-1 mb-6 text-sub">For {state.identifier}</p>
      <form noValidate className="space-y-4" onSubmit={f.submit(async (v) => { await authService.resetPassword(state.identifier, v.password); toast.success('Password changed. Log in with the new one.'); go('/login', { replace: true }) })}>
        <PasswordField label="New password" autoComplete="new-password" hint="At least 8 characters with a letter and a number" {...f.field('password')} /><PasswordField label="Confirm new password" autoComplete="new-password" {...f.field('confirm')} /><ErrorNote>{f.formError}</ErrorNote>
        <Button type="submit" size="lg" full busy={f.busy}>Save new password</Button>
      </form>
    </>
  )
}
