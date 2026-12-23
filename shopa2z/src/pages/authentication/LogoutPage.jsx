import { LogOut } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { usePageTitle } from '@/hooks/usePageTitle'

export default function LogoutPage() {
  usePageTitle('Log out')
  const { user, logout } = useAuth()
  const [busy, setBusy] = useState(false)
  const go = useNavigate()
  const toast = useToast()
  if (!user) return <div className="py-4 text-center"><h1 className="text-[28px]">You are logged out</h1><p className="mt-2 mb-6 text-sub">Your cart is still saved on this device.</p><Button to="/login" size="lg" full>Log in</Button><Button to="/" variant="outline" full className="mt-3">Go to homepage</Button></div>
  return (
    <div className="py-4 text-center">
      <span className="mx-auto mb-5 grid size-20 place-items-center rounded-full bg-[#fff2cc] text-[#8a6100]"><LogOut className="size-9" /></span>
      <h1 className="text-[28px]">Log out of ShopA2Z?</h1><p className="mt-2 text-sub">You are logged in as {user.name}. Your cart stays saved on this device.</p>
      <div className="mt-7 space-y-3"><Button size="lg" full busy={busy} onClick={async () => { setBusy(true); try { await logout(); toast.success('You are logged out') } finally { setBusy(false) } }}>Log out</Button><Button variant="outline" full onClick={() => go(-1)}>Stay logged in</Button></div>
    </div>
  )
}
