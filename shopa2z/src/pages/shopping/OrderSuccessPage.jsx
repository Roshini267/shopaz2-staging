import { CircleCheck } from 'lucide-react'
import { Navigate, useLocation } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { DemoNote } from '@/components/common/ui'
import { usePageTitle } from '@/hooks/usePageTitle'
import { inr, plural } from '@/utils/format'

export default function OrderSuccessPage() {
  usePageTitle('Order placed')
  const s = useLocation().state
  if (!s?.orders) return <Navigate to="/orders" replace />
  return (
    <div className="wrap max-w-2xl py-14 text-center">
      <span className="mx-auto mb-5 grid size-24 animate-pop place-items-center rounded-full bg-[#e2f3e7] text-fresh"><CircleCheck className="size-14" /></span>
      <h1 className="text-[34px]">Your order is placed</h1><p className="mt-2 text-lg text-sub">Demo payment of {inr(s.total)} recorded.</p>
      <div className="card mt-7 p-5 text-left"><p className="mb-3 font-bold">{s.orders.length > 1 ? `Your items come from ${plural(s.orders.length, 'seller')}, so each one ships separately.` : 'Order number'}</p><ul className="divide-y divide-line">{s.orders.map((id) => <li key={id} className="flex flex-wrap items-center justify-between gap-3 py-3"><span className="num font-bold">{id}</span><Button size="sm" variant="outline" to={`/orders/${id}/track`}>Track order</Button></li>)}</ul></div>
      <DemoNote className="mt-4 text-left">To see the order move, log in as the farmer or seller and accept it, then as the delivery partner to deliver it.</DemoNote>
      <div className="mt-7 flex flex-wrap justify-center gap-3"><Button to="/orders">Go to My Orders</Button><Button to="/shop" variant="outline">Continue shopping</Button></div>
    </div>
  )
}
