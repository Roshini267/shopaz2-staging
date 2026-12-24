import { Package, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { ConfirmDialog, Modal } from '@/components/common/Modal'
import { Async, DetailList, EmptyState, Status, Tabs } from '@/components/common/ui'
import { DashHead } from '@/components/layout/DashboardLayout'
import { MiniItems } from '@/components/products/OrderSummary'
import { useAuth } from '@/context/AuthContext'
import { useShop } from '@/context/ShopContext'
import { useToast } from '@/context/ToastContext'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useQuery } from '@/hooks/useQuery'
import { orderService } from '@/services'
import { date, inr, plural } from '@/utils/format'

const groups = { All: () => true, Processing: (o) => ['Placed', 'Packed'].includes(o.status), Shipped: (o) => ['Shipped', 'Out for delivery'].includes(o.status), Delivered: (o) => o.status === 'Delivered', Cancelled: (o) => o.status === 'Cancelled' }

export function OrderDetails({ order }) {
  const addr = order.address ?? {}
  const pay = order.payment ?? {}
  const isDemo = Boolean(order.isDemoPayment || String(pay.method || '').toUpperCase().startsWith('DEMO_'))
  return <><MiniItems items={order.items ?? []} /><DetailList items={{ Order: order.orderNumber ?? order.id, Placed: date(order.date), 'Sold by': order.sellerName, Items: inr(order.subtotal), Delivery: order.delivery ? inr(order.delivery) : 'Free', ...(order.discount ? { Coupon: `− ${inr(order.discount)}` } : {}), Total: inr(order.total), Payment: `${pay.method ?? 'DEMO'}, ${pay.status ?? 'Pending'}${isDemo ? ' (demo)' : ''}`, 'Deliver to': `${addr.name ?? ''}, ${addr.line ?? ''}, ${addr.city ?? ''} ${addr.pincode ?? ''}` }} /></>
}

export default function OrdersPage() {
  usePageTitle('My orders')
  const { user } = useAuth()
  const { products, add } = useShop()
  const toast = useToast()
  const [tab, setTab] = useState('All')
  const [view, setView] = useState(null)
  const [cancel, setCancel] = useState(null)
  const [busy, setBusy] = useState(false)
  const q = useQuery(() => orderService.list({ customerId: user.id }).then((r) => r.sort((a, b) => new Date(b.date) - new Date(a.date))), [user.id], ['orders'])
  const reorder = (o) => {
    const ok = o.items.filter((i) => { const p = products.find((x) => x.id === i.productId && x.status === 'Live'); return p && p.stock >= i.qty && add(p, i.qty, true) })
    if (ok.length) toast.success(`${plural(ok.length, 'item')} added to cart${ok.length < o.items.length ? '. The rest are not available.' : ''}`, { label: 'View cart', to: '/cart' })
    else toast.error('These items are not available right now')
  }
  const doCancel = async () => { setBusy(true); try { await orderService.setStatus(cancel.id, 'Cancelled'); toast.success('Order cancelled. Demo refund recorded.') } catch (e) { toast.error(e.message) } setBusy(false); setCancel(null) }
  return (
    <>
      <DashHead title="My Orders" />
      <Async query={q} empty={<EmptyState icon={Package} title="No orders yet" text="When you buy something, it will show here." action={<Button to="/shop">Start shopping</Button>} />}>
        {(orders) => {
          const list = orders.filter(groups[tab])
          return (
            <>
              <Tabs value={tab} onChange={setTab} label="Order status" tabs={Object.keys(groups).map((g) => ({ id: g, label: g, count: orders.filter(groups[g]).length }))} />
              <ul className="mt-4 space-y-4">
                {list.map((o) => (
                  <li key={o.id} className="card p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3"><span className="text-sm text-sub"><b className="num text-ink">{o.id}</b> placed {date(o.date)}</span><Status value={o.status} /></div>
                    <div className="flex flex-wrap items-center gap-4 pt-4"><div className="flex -space-x-3">{o.items.slice(0, 3).map((i, idx) => <img key={`${i.productId}-${i.variantId ?? idx}`} src={i.image} alt="" className="size-16 rounded-xl border border-line bg-white object-contain p-1" />)}</div><div className="min-w-0 flex-1"><p className="line-clamp-1 font-bold">{o.items.map((i) => i.name).join(', ')}</p><p className="text-sm text-sub">From {o.sellerName}</p></div><p className="num text-lg font-extrabold">{inr(o.total)}</p></div>
                    <div className="mt-4 flex flex-wrap gap-2">{o.status !== 'Cancelled' && <Button size="sm" to={`/orders/${o.id}/track`}>Track order</Button>}<Button size="sm" variant="outline" onClick={() => setView(o)}>Order details</Button>{['Delivered', 'Cancelled'].includes(o.status) && <Button size="sm" variant="outline" icon={RefreshCw} onClick={() => reorder(o)}>Reorder</Button>}{o.status === 'Delivered' && <Button size="sm" variant="ghost" to={`/returns?order=${o.id}`}>Return an item</Button>}{['Placed', 'Packed'].includes(o.status) && <Button size="sm" variant="ghost" onClick={() => setCancel(o)}>Cancel order</Button>}</div>
                  </li>
                ))}
              </ul>
              {!list.length && <EmptyState icon={Package} title={`No ${tab.toLowerCase()} orders`} className="mt-4" />}
            </>
          )
        }}
      </Async>
      <p className="mt-6 text-sm text-sub">Problem with an order? <Link to="/returns" className="font-bold text-fresh underline">Open returns and complaints</Link></p>
      <Modal open={!!view} onClose={() => setView(null)} title="Order details">{view && <OrderDetails order={view} />}</Modal>
      <ConfirmDialog open={!!cancel} onClose={() => setCancel(null)} onConfirm={doCancel} busy={busy} title="Cancel this order?" text={cancel && `${cancel.items.map((i) => i.name).join(', ')} will not be sent.`} confirm="Cancel order" cancel="Keep order" danger />
    </>
  )
}
