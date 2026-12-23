import { CircleCheck } from 'lucide-react'
import { Button } from '@/components/common/Button'
import { useAuth } from '@/context/AuthContext'
import { usePageTitle } from '@/hooks/usePageTitle'

export default function RegistrationSuccessPage() {
  usePageTitle('Account created')
  const { user } = useAuth()
  return (
    <div className="py-4 text-center">
      <span className="mx-auto mb-5 grid size-20 place-items-center rounded-full bg-[#e2f3e7] text-fresh"><CircleCheck className="size-11" /></span>
      <h1 className="text-[28px]">{user ? `You're in, ${user.name.split(' ')[0]}` : 'Account created'}</h1><p className="mt-2 text-sub">Your ShopA2Z account is ready, with 100 welcome points inside.</p>
      <div className="mt-7 space-y-3"><Button to="/shop" size="lg" full>Start shopping</Button><Button to="/farmer/register" variant="outline" full>I want to sell my farm produce</Button><Button to="/seller/register" variant="outline" full>I want to sell products</Button></div>
    </div>
  )
}
