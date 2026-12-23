import { ClipboardList } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/common/Button'
import { ConfirmDialog, Modal } from '@/components/common/Modal'
import { Async, EmptyState, Status, Tabs } from '@/components/common/ui'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { useQuery } from '@/hooks/useQuery'
import { orderService } from '@/services'
import { OrderDetails } from '@/pages/customer/OrdersPage'
import { dateTime, inr } from '@/utils/format'

const groups = { incoming: ['Incoming', (o) => o.status === 'Placed'], accepted: ['Accepted', (o) => ['Packed', 'Shipped', 'Out for delivery'].includes(o.status)], completed: ['Completed', (o) => o.status === 'Delivered'], cancelled: ['Cancelled', (o) => o.status === 'Cancelled'] }

/** Order list for farmers and sellers. They accept, pack and hand over; the delivery partner does the rest. */
export function PartnerOrders() {
  const { user } = useAuth()
  const toast = useToast()
  const [tab, setTab] = useState('incoming')
  const [view, setView] = useState(null)
  const [reject, setReject] = useState(null)
  const [busy, setBusy] = useState('')
  const q = useQuery(() => orderService.list({ sellerId: user.id }).then((r) => r.sort((a, b) => new Date(b.date) - new Date(a.date))), [user.id], ['orders'])
  const move = async (o, status, done) => { setBusy(o.id); try { await orderService.setStatus(o.id, status); toast.success(done) } catch (e) { toast.error(e.message) } setBusy(''); setReject(null) }
  return (
    <Async query={q}>
      {(orders) => {
        const list = orders.filter(groups[tab][1])
        return (
          <>
            <Tabs value={tab} onChange={setTab} label="Order status" tabs={Object.entries(groups).map(([id, [label, fn]]) => ({ id, label, count: orders.filter(fn).length }))} />
            <ul className="mt-4 space-y-4">
              {list.map((o) => (
                <li key={o.id} className="card p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-sm text-sub"><b className="num text-ink">{o.id}</b>, {dateTime(o.date)}</span><Status value={o.status} /></div>
                  <ul className="mt-3 divide-y divide-line">{o.items.map((i) => <li key={i.productId} className="flex items-center gap-3 py-2"><img src={i.image} alt="" className="size-14 rounded-xl border border-line object-contain p-1" /><b className="flex-1">{i.name}</b><span className="num text-lg font-extrabold">{i.qty} {i.unit}</span></li>)}</ul>
                  <div className="mt-3 flex flex-wrap items-center gap-2"><p className="mr-auto text-[15px]">{o.customerName}, {o.address.city} <b className="num ml-2">{inr(o.subtotal)}</b></p><Button size="sm" variant="ghost" onClick={() => setView(o)}>Details</Button>
                    {o.status === 'Placed' && <><Button size="sm" variant="outline" onClick={() => setReject(o)}>Reject</Button><Button size="sm" variant="green" busy={busy === o.id} onClick={() => move(o, 'Packed', 'Order accepted. Pack it for pickup.')}>Accept and pack</Button></>}
                    {o.status === 'Packed' && <Button size="sm" variant="green" busy={busy === o.id} onClick={() => move(o, 'Shipped', 'Handed to the delivery partner')}>Hand to delivery</Button>}
                  </div>
                </li>
              ))}
            </ul>
            {!list.length && <EmptyState icon={ClipboardList} title={`No ${groups[tab][0].toLowerCase()} orders`} className="mt-4" />}
            <Modal open={!!view} onClose={() => setView(null)} title="Order details">{view && <OrderDetails order={view} />}</Modal>
            <ConfirmDialog open={!!reject} onClose={() => setReject(null)} title="Reject this order?" text="The customer gets a full refund (demo) and the stock returns to your listing." confirm="Reject order" cancel="Keep order" danger busy={busy === reject?.id} onConfirm={() => move(reject, 'Cancelled', 'Order rejected and refunded')} />
          </>
        )
      }}
    </Async>
  )
}
