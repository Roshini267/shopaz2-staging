import { MapPin, PackageX, Truck } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { Async, Breadcrumbs, DemoNote, EmptyState, Status, Timeline } from '@/components/common/ui'
import { MiniItems } from '@/components/products/OrderSummary'
import { useAuth } from '@/context/AuthContext'
import { ORDER_FLOW } from '@/data/orders'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useQuery } from '@/hooks/useQuery'
import { orderService } from '@/services'
import { date, inr } from '@/utils/format'
import { isAdmin } from '@/utils/roles'

export default function OrderTrackingPage() {
  const { id } = useParams()
  const { user } = useAuth()
  usePageTitle('Track order')
  const q = useQuery(() => orderService.get(id).then((o) => { if (o.customerId !== user.id && !isAdmin(user)) throw new Error('This order belongs to another account'); return o }), [id, user.id], ['orders'])
  if (q.error) return <EmptyState heading="h1" icon={PackageX} title="We could not open this order" text={q.error.message} action={<Button to="/orders">Go to My Orders</Button>} />
  return (
    <Async query={q}>
      {(o) => (
        <>
          <Breadcrumbs items={[{ label: 'My Orders', to: '/orders' }, { label: o.id }]} />
          <div className="mb-5 flex flex-wrap items-center gap-3"><h1 className="text-[26px] sm:text-[30px]">{o.status === 'Delivered' ? 'Delivered' : o.status === 'Cancelled' ? 'Order cancelled' : `Arriving by ${date(new Date(new Date(o.date).getTime() + 4 * 86400000))}`}</h1><Status value={o.status} /></div>
          <div className="grid items-start gap-5 xl:grid-cols-[1fr_360px]">
            <section className="card p-5 sm:p-7"><h2 className="mb-5 text-xl">Order status</h2><Timeline steps={ORDER_FLOW} history={o.history} cancelled={o.status === 'Cancelled'} /></section>
            <div className="space-y-5">
              <section className="card p-5"><h2 className="mb-4 text-lg">Items from {o.sellerName}</h2><MiniItems items={o.items} /><p className="num flex justify-between border-t border-line pt-3 font-extrabold"><span>Total</span>{inr(o.total)}</p></section>
              <section className="card space-y-4 p-5"><h2 className="text-lg">Delivery information</h2><p className="flex gap-3"><MapPin className="mt-0.5 size-5 shrink-0 text-fresh" /><span><b>{o.address.name}</b><br />{o.address.line}, {o.address.city}, {o.address.state} {o.address.pincode}<br />{o.address.phone}</span></p><p className="flex gap-3"><Truck className="mt-0.5 size-5 shrink-0 text-fresh" /><span><b>{o.deliveryOption}</b><br /><span className="text-sub">{o.deliveryPartnerId ? 'A delivery partner is assigned' : 'A delivery partner is assigned after packing'}</span></span></p></section>
              <DemoNote>Live map tracking needs a maps service, which is not connected yet.</DemoNote>
            </div>
          </div>
        </>
      )}
    </Async>
  )
}
