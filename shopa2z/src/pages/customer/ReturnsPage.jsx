import { MessageSquareWarning, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { Async, EmptyState, ErrorNote, Status, Tabs, Timeline } from '@/components/common/ui'
import { PhotoField, SelectField, TextArea, TextField } from '@/components/forms/Fields'
import { DashHead } from '@/components/layout/DashboardLayout'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { useForm } from '@/hooks/useForm'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useQuery } from '@/hooks/useQuery'
import { RETURN_FLOW, complaintService, orderService, returnService } from '@/services'
import { date, inr } from '@/utils/format'
import { chosen, required } from '@/utils/validate'

const reasons = ['Item is defective', 'Item is damaged', 'Wrong item received', 'Quality is not as expected', 'Size or fit issue', 'I changed my mind']

function ReturnForm({ orders, returns, onDone }) {
  const { user } = useAuth()
  const toast = useToast()
  const [params] = useSearchParams()
  const taken = new Set(returns.map((r) => `${r.orderId}:${r.productId}`))
  const options = orders.filter((o) => o.status === 'Delivered').flatMap((o) => o.items.filter((i) => !taken.has(`${o.id}:${i.productId}`)).map((i) => ({ id: `${o.id}:${i.productId}`, name: `${i.name} (${o.id})`, o, i })))
  const wanted = options.find((x) => x.o.id === params.get('order'))?.id ?? ''
  const f = useForm({ item: wanted, reason: '', details: '', images: [] }, { item: chosen('the item to return'), reason: chosen('a reason'), images: (v, all) => (['Item is defective', 'Item is damaged'].includes(all.reason) && !v.length ? 'Add at least one photo of the problem' : '') })
  const send = async (v) => {
    const { o, i } = options.find((x) => x.id === v.item)
    await returnService.create({ orderId: o.id, customerId: user.id, customerName: user.name, sellerId: o.sellerId, productId: i.productId, productName: i.name, image: i.image, amount: i.price * i.qty, reason: v.reason, details: v.details, images: v.images })
    toast.success('Return requested. We will review it soon.'); onDone()
  }
  if (!options.length) return <EmptyState icon={RotateCcw} title="Nothing to return" text="Delivered items show here for a return request." action={<Button to="/orders">Go to My Orders</Button>} />
  return (
    <form noValidate onSubmit={f.submit(send)} className="card space-y-4 p-5 sm:p-6">
      <SelectField label="Item" placeholder="Choose an item" options={options} {...f.field('item')} /><SelectField label="Reason" placeholder="Choose a reason" options={reasons} {...f.field('reason')} />
      <TextArea label="Tell us more" optional {...f.field('details')} /><PhotoField label="Photos" hint="Clear photos help us approve faster. Up to 4." {...f.field('images')} />
      <ErrorNote>{f.formError}</ErrorNote><Button type="submit" size="lg" busy={f.busy}>Request return</Button>
    </form>
  )
}

function ComplaintForm({ orders, onDone }) {
  const { user } = useAuth()
  const toast = useToast()
  const f = useForm({ orderId: '', type: '', subject: '', details: '', images: [] }, { orderId: chosen('an order'), type: chosen('the type of problem'), subject: required('a short summary'), details: required('what happened') })
  const send = async (v) => { await complaintService.create({ ...v, customerId: user.id, customerName: user.name, against: orders.find((o) => o.id === v.orderId)?.sellerName ?? 'Seller' }); toast.success('Complaint sent. You can follow its status here.'); onDone() }
  return (
    <form noValidate onSubmit={f.submit(send)} className="card space-y-4 p-5 sm:p-6">
      <div className="grid gap-4 sm:grid-cols-2"><SelectField label="Order" placeholder="Choose an order" options={orders.map((o) => ({ id: o.id, name: `${o.id}: ${o.items[0].name}` }))} {...f.field('orderId')} /><SelectField label="Type of problem" placeholder="Choose one" options={['Product damage', 'Late delivery', 'Seller dispute', 'Payment problem', 'Other']} {...f.field('type')} /></div>
      <TextField label="Short summary" maxLength={90} {...f.field('subject')} /><TextArea label="What happened?" {...f.field('details')} /><PhotoField label="Photos" optional {...f.field('images')} /><ErrorNote>{f.formError}</ErrorNote><Button type="submit" size="lg" busy={f.busy}>Send complaint</Button>
    </form>
  )
}

export default function ReturnsPage() {
  usePageTitle('Returns and refunds')
  const { user } = useAuth()
  const [params] = useSearchParams()
  const [tab, setTab] = useState(params.get('order') ? 'new' : 'status')
  const orders = useQuery(() => orderService.list({ customerId: user.id }), [user.id], ['orders'])
  const returns = useQuery(() => returnService.list({ customerId: user.id }), [user.id], ['returns'])
  const complaints = useQuery(() => complaintService.list({ customerId: user.id }), [user.id], ['complaints'])
  return (
    <>
      <DashHead title="Returns & Refunds" text="Request a return, follow your refund, or raise a complaint." />
      <Tabs label="Sections" value={tab} onChange={setTab} tabs={[{ id: 'status', label: 'My returns', count: returns.data?.length }, { id: 'new', label: 'Request a return' }, { id: 'complaints', label: 'My complaints', count: complaints.data?.length }, { id: 'complain', label: 'Raise a complaint' }]} />
      <div className="mt-4">
        {tab === 'new' && <Async query={orders}>{(o) => <Async query={returns}>{(r) => <ReturnForm orders={o} returns={r} onDone={() => setTab('status')} />}</Async>}</Async>}
        {tab === 'complain' && <Async query={orders} empty={<EmptyState icon={MessageSquareWarning} title="No orders to complain about" text="Complaints are linked to an order." />}>{(o) => <ComplaintForm orders={o} onDone={() => setTab('complaints')} />}</Async>}
        {tab === 'status' && <Async query={returns} empty={<EmptyState icon={RotateCcw} title="No returns" text="Your return requests and refunds will show here." action={<Button onClick={() => setTab('new')}>Request a return</Button>} />}>{(list) => <ul className="space-y-4">{list.map((r) => <li key={r.id} className="card grid gap-6 p-5 md:grid-cols-[1fr_260px]"><div className="flex gap-4"><img src={r.image} alt="" className="size-20 rounded-xl border border-line object-contain p-1" /><div><p className="font-bold">{r.productName}</p><p className="text-sm text-sub">{r.id}, order {r.orderId}</p><p className="mt-2 text-[15px]">{r.reason}{r.details && `. ${r.details}`}</p><p className="num mt-2 font-extrabold">Refund: {inr(r.amount)} <span className="font-normal text-sub">(demo)</span></p>{r.images?.length > 0 && <div className="mt-3 flex gap-2">{r.images.map((s, i) => <img key={i} src={s} alt={`Evidence ${i + 1}`} className="size-14 rounded-lg border border-line object-cover" />)}</div>}</div></div><Timeline steps={RETURN_FLOW} history={r.history ?? []} cancelled={r.status === 'Rejected'} /></li>)}</ul>}</Async>}
        {tab === 'complaints' && <Async query={complaints} empty={<EmptyState icon={MessageSquareWarning} title="No complaints" text="We hope it stays that way." />}>{(list) => <ul className="space-y-4">{list.map((c) => <li key={c.id} className="card p-5"><div className="flex flex-wrap items-center justify-between gap-2"><b>{c.subject}</b><Status value={c.status} /></div><p className="text-sm text-sub">{c.type}{c.orderId ? `, order ${c.orderId}` : ''}, {date(c.date)}</p><p className="mt-2">{c.details || c.message}</p>{(c.remarks ?? []).map((r, i) => <p key={i} className="mt-3 rounded-xl bg-ivory p-3 text-sm"><b>ShopEZ support:</b> {r.text}</p>)}</li>)}</ul>}</Async>}
      </div>
    </>
  )
}
