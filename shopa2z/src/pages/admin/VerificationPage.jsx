import { FileText, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/common/Button'
import { Modal } from '@/components/common/Modal'
import { Async, Badge, DetailList, EmptyState, ErrorNote, Status, Tabs } from '@/components/common/ui'
import { TextArea } from '@/components/forms/Fields'
import { DashHead } from '@/components/layout/DashboardLayout'
import { useToast } from '@/context/ToastContext'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useQuery } from '@/hooks/useQuery'
import { partnerService } from '@/services'
import { date } from '@/utils/format'

export default function VerificationPage() {
  usePageTitle('Verification')
  const toast = useToast()
  const [tab, setTab] = useState('Pending')
  const [open, setOpen] = useState(null)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const q = useQuery(() => partnerService.list(), [], ['applications'])
  const show = (a) => { setOpen(a); setNote(a.remarks); setError('') }
  const decide = async (status) => {
    if (status === 'Rejected' && !note.trim()) return setError('Write a reason, so the applicant knows what to fix')
    await partnerService.decide(open.id, status, note.trim()); toast.success(`${open.name} was ${status.toLowerCase()}`); setOpen(null)
  }
  return (
    <>
      <DashHead title="Farmer & seller verification" text="Check the details, then approve or reject." />
      <Async query={q}>
        {(apps) => {
          const list = apps.filter((a) => a.status === tab)
          return (
            <>
              <Tabs label="Status" value={tab} onChange={setTab} tabs={['Pending', 'Approved', 'Rejected'].map((s) => ({ id: s, label: s, count: apps.filter((a) => a.status === s).length }))} />
              <ul className="mt-4 grid gap-4 md:grid-cols-2">{list.map((a) => <li key={a.id} className="card p-5"><div className="flex items-start justify-between gap-3"><div><Badge tone={a.type === 'farmer' ? 'green' : 'blue'}>{a.type === 'farmer' ? 'Farmer' : 'Seller'}</Badge><h2 className="mt-1.5 text-lg">{a.business ?? a.name}</h2><p className="text-sm text-sub">{a.name}, {a.district}, {a.state}</p></div><Status value={a.status} /></div><p className="mt-3 flex items-center gap-2 text-sm"><FileText className="size-4 text-fresh" />{a.document || 'No document added'}</p>{a.remarks && <p className="mt-2 text-sm text-sub">Remark: {a.remarks}</p>}<div className="mt-4 flex items-center justify-between"><span className="text-sm text-sub">{date(a.date)}</span><Button size="sm" onClick={() => show(a)}>{a.status === 'Pending' ? 'Review' : 'View details'}</Button></div></li>)}</ul>
              {!list.length && <EmptyState icon={ShieldCheck} title={`No ${tab.toLowerCase()} applications`} className="mt-4" />}
            </>
          )
        }}
      </Async>
      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.business ?? open?.name ?? ''} wide>{open && <div className="space-y-4"><DetailList items={{ Applicant: open.name, Mobile: open.phone, Email: open.email, ...open.details, Document: open.document || 'None', 'Applied on': date(open.date) }} />{open.status === 'Pending' ? <><TextArea id="note" label="Remarks" optional rows={3} value={note} onChange={(e) => { setNote(e.target.value); setError('') }} /><ErrorNote>{error}</ErrorNote><div className="flex flex-wrap justify-end gap-3"><Button variant="danger" onClick={() => decide('Rejected')}>Reject</Button><Button variant="green" onClick={() => decide('Approved')}>Approve</Button></div></> : open.remarks && <p className="rounded-xl bg-ivory p-4"><b>Remark:</b> {open.remarks}</p>}</div>}</Modal>
    </>
  )
}
