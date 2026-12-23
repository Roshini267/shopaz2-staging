import { useState } from 'react'
import { Button } from '@/components/common/Button'
import { DataTable } from '@/components/common/DataTable'
import { ConfirmDialog, Modal } from '@/components/common/Modal'
import { Async, Status, Tabs, Timeline } from '@/components/common/ui'
import { SelectField } from '@/components/forms/Fields'
import { DashHead } from '@/components/layout/DashboardLayout'
import { useToast } from '@/context/ToastContext'
import { ORDER_FLOW } from '@/data/orders'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useQuery } from '@/hooks/useQuery'
import { OrderDetails } from '@/pages/customer/OrdersPage'
import { orderService, userService } from '@/services'
import { date, inr } from '@/utils/format'

export default function OrdersPage() {
  usePageTitle('Orders and delivery')
  const toast = useToast()
  const [tab, setTab] = useState('All')
  const [openId, setOpenId] = useState(null)
  const [cancel, setCancel] = useState(null)
  const q = useQuery(async () => { const [orders, partners] = await Promise.all([orderService.list(), userService.list({ role: 'delivery' })]); return { orders: orders.sort((a, b) => new Date(b.date) - new Date(a.date)), partners } }, [], ['orders', 'users'])
  const move = async (o, s) => { try { await orderService.setStatus(o.id, s); toast.success(`${o.id}: ${s.toLowerCase()}`) } catch (e) { toast.error(e.message) } setCancel(null) }
  const open = q.data?.orders.find((o) => o.id === openId)
  const next = (o) => ORDER_FLOW[ORDER_FLOW.indexOf(o.status) + 1]
  const live = (o) => !['Delivered', 'Cancelled'].includes(o.status)
  return (
    <>
      <DashHead title="Orders & delivery" text="Follow every order and step in where needed." />
      <Async query={q}>
        {({ orders, partners }) => (
          <>
            <Tabs label="Status" value={tab} onChange={setTab} tabs={['All', ...ORDER_FLOW, 'Cancelled'].map((s) => ({ id: s, label: s, count: s === 'All' ? orders.length : orders.filter((o) => o.status === s).length }))} />
            <div className="mt-4" key={tab}><DataTable rows={orders.filter((o) => tab === 'All' || o.status === tab)} search={(o) => `${o.id} ${o.customerName} ${o.sellerName}`} empty="No orders here" columns={[{ key: 'id', label: 'Order', render: (o) => <span className="num"><b>{o.id}</b><span className="block text-sm font-normal text-sub">{date(o.date)}</span></span> }, { key: 'customerName', label: 'Customer' }, { key: 'sellerName', label: 'Seller' }, { key: 'total', label: 'Total', align: 'right', render: (o) => inr(o.total) }, { key: 'partner', label: 'Delivery', render: (o) => partners.find((p) => p.id === o.deliveryPartnerId)?.name ?? 'Not assigned' }, { key: 'status', label: 'Status', render: (o) => <Status value={o.status} /> }]} actions={(o) => <Button size="sm" variant="outline" onClick={() => setOpenId(o.id)}>Manage</Button>} /></div>
            <Modal open={!!open} onClose={() => setOpenId(null)} title={`Order ${open?.id ?? ''}`} wide>{open && <div className="grid gap-6 sm:grid-cols-2"><div><OrderDetails order={open} /></div><div><Timeline steps={ORDER_FLOW} history={open.history} cancelled={open.status === 'Cancelled'} />{live(open) && <div className="mt-6 space-y-3"><SelectField id="partner" label="Delivery partner" placeholder="Not assigned" value={open.deliveryPartnerId ?? ''} options={partners} onChange={async (e) => { await orderService.update(open.id, { deliveryPartnerId: e.target.value || null }); toast.success('Delivery partner updated') }} /><Button full variant="green" onClick={() => move(open, next(open))}>Mark as {next(open).toLowerCase()}</Button>{['Placed', 'Packed'].includes(open.status) && <Button full variant="outline" onClick={() => setCancel(open)}>Cancel and refund</Button>}</div>}</div></div>}</Modal>
            <ConfirmDialog open={!!cancel} onClose={() => setCancel(null)} danger title="Cancel this order?" text="The customer gets a full refund (demo) and stock is returned." confirm="Cancel order" cancel="Keep order" onConfirm={() => move(cancel, 'Cancelled')} />
          </>
        )}
      </Async>
    </>
  )
}
