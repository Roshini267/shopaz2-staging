import { MessageSquareWarning } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/common/Button'
import { DataTable } from '@/components/common/DataTable'
import { Modal } from '@/components/common/Modal'
import { Async, DetailList, EmptyState, Status, Tabs } from '@/components/common/ui'
import { SelectField, TextArea } from '@/components/forms/Fields'
import { DashHead } from '@/components/layout/DashboardLayout'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useQuery } from '@/hooks/useQuery'
import { complaintService, enquiryService } from '@/services'
import { date, dateTime } from '@/utils/format'

const types = { all: 'All complaints', PRODUCT: 'Product / damage', ORDER: 'Order / seller', DELIVERY: 'Delivery', PAYMENT: 'Payment', enquiries: 'Enquiries' }
function Resolve({ c, onDone }) {
  const { user } = useAuth()
  const [status, setStatus] = useState(c.status)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const save = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await complaintService.addRemark(c.id, { by: user.name, text: text.trim() }, status)
      onDone()
    } catch (err) {
      setError(err?.message || 'Could not update complaint.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <form onSubmit={save} className="space-y-4">
      <p>{c.details || c.message}</p><DetailList items={{ Customer: c.customerName, Against: c.against, Order: c.orderId || 'N/A', Type: c.type, Raised: date(c.date) }} />
      <div><p className="mb-2 font-bold">Evidence</p>{c.images?.length ? <div className="flex flex-wrap gap-3">{c.images.map((s, i) => <img key={i} src={s} alt={`Evidence ${i + 1}`} className="size-28 rounded-xl border border-line object-contain" />)}</div> : <p className="text-sm text-sub">No photos were added</p>}</div>
      {c.remarks?.length > 0 && <ul className="space-y-2">{c.remarks.map((r, i) => <li key={i} className="rounded-xl bg-ivory p-3 text-sm"><b>{r.by}</b> <span className="text-sub">{dateTime(r.at)}</span><p>{r.text}</p></li>)}</ul>}
      <SelectField id="cstatus" label="Resolution status" options={['Open', 'In progress', 'Resolved', 'Closed']} value={status} onChange={(e) => setStatus(e.target.value)} /><TextArea id="remark" label="Admin remark" optional hint="The customer can read this" rows={3} value={text} onChange={(e) => setText(e.target.value)} />
      {error && <p role="alert" className="text-sm font-medium text-[#a3121c]">{error}</p>}
      <Button type="submit" full busy={busy} disabled={status === c.status && !text.trim()}>Save update</Button>
    </form>
  )
}
export default function ComplaintsPage() {
  usePageTitle('Complaints and disputes')
  const toast = useToast()
  const [tab, setTab] = useState('all')
  const [open, setOpen] = useState(null)
  const q = useQuery(async () => { const [complaints, enquiries] = await Promise.all([complaintService.list({ scope: 'all' }), enquiryService.list()]); return { complaints, enquiries } }, [], ['complaints', 'enquiries'])
  return (
    <>
      <DashHead title="Complaints & disputes" text="Look at the evidence, reply and close the case." />
      <Async query={q}>
        {({ complaints, enquiries }) => {
          const matchTab = (c, key) => key === 'all' || c.type === key || (key === 'PRODUCT' && c.type === 'Product damage') || (key === 'ORDER' && c.type === 'Seller dispute') || (key === 'DELIVERY' && c.type === 'Late delivery') || (key === 'PAYMENT' && c.type === 'Payment problem')
          const list = complaints.filter((c) => matchTab(c, tab))
          return (
            <>
              <Tabs label="Type" value={tab} onChange={setTab} tabs={Object.entries(types).map(([id, label]) => ({ id, label, count: id === 'enquiries' ? enquiries.length : complaints.filter((c) => matchTab(c, id)).length }))} />
              <div className="mt-4">{tab === 'enquiries' ? <DataTable rows={enquiries} empty="No enquiries yet" columns={[{ key: 'subject', label: 'Request', render: (e) => <span><b>{e.subject ?? e.email}</b><span className="block text-sm font-normal text-sub">{e.message}</span></span> }, { key: 'kind', label: 'Type' }, { key: 'name', label: 'From', render: (e) => (e.name ? `${e.name}, ${e.phone ?? e.email}` : 'Website visitor') }, { key: 'status', label: 'Status', render: (e) => <Status value={e.status} /> }]} actions={(e) => e.status !== 'Closed' && <Button size="sm" variant="outline" onClick={() => enquiryService.update(e.id, { status: e.status === 'Received' ? 'Contacted' : 'Closed' })}>{e.status === 'Received' ? 'Mark contacted' : 'Close'}</Button>} /> : <ul className="space-y-3">{list.map((c) => <li key={c.id} className="card flex flex-wrap items-center gap-4 p-5"><div className="min-w-0 flex-1 basis-64"><p className="font-bold">{c.subject}</p><p className="text-sm text-sub">{c.type}, {c.customerName}, {date(c.date)}</p></div><Status value={c.status} /><Button size="sm" onClick={() => setOpen(c)}>Open case</Button></li>)}</ul>}</div>
              {tab !== 'enquiries' && !list.length && <EmptyState icon={MessageSquareWarning} title="Nothing here" />}
            </>
          )
        }}
      </Async>
      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.subject ?? ''} wide>{open && <Resolve c={open} onDone={() => { setOpen(null); toast.success('Case updated') }} />}</Modal>
    </>
  )
}
