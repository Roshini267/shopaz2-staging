import { CircleCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '@/components/common/Button'
import { Modal } from '@/components/common/Modal'
import { ErrorNote } from '@/components/common/ui'
import { useAuth } from '@/context/AuthContext'
import { useForm } from '@/hooks/useForm'
import { enquiryService } from '@/services'
import { inputDate } from '@/utils/format'
import { phone, required } from '@/utils/validate'
import { TextArea, TextField } from './Fields'

/** One enquiry form for travel, stays, packages and local services. Admins see the result under Complaints > Enquiries. */
export function EnquiryModal({ target, onClose, dateLabel = 'Preferred date' }) {
  const { user } = useAuth()
  const [sent, setSent] = useState(null)
  const f = useForm({ name: user?.name ?? '', phone: user?.phone ?? '', date: '', message: '' }, { name: required('your name'), phone, date: (v) => (v && v >= inputDate() ? '' : 'Choose today or a later date') })
  useEffect(() => { if (target) { setSent(null); f.setValues((v) => ({ ...v, date: target.date ?? v.date, message: '' })) } }, [target]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Modal open={!!target} onClose={onClose} title={sent ? 'Request sent' : target?.title ?? ''}>
      {sent ? <div className="text-center"><CircleCheck className="mx-auto size-14 text-fresh" /><p className="mt-3">Your reference is <b className="num">{sent.id}</b>. This is a request, not a confirmed booking.</p><Button className="mt-5" onClick={onClose}>Done</Button></div> : target && (
        <form noValidate onSubmit={f.submit(async (v) => setSent(await enquiryService.create({ kind: target.kind, subject: target.subject, userId: user?.id, ...v })))} className="space-y-4">
          <p className="rounded-xl bg-ivory p-3.5 text-sm font-semibold">{target.subject}</p>
          <TextField label="Your name" autoComplete="name" {...f.field('name')} /><TextField label="Mobile number" inputMode="numeric" maxLength={10} {...f.field('phone')} /><TextField label={dateLabel} type="date" min={inputDate()} {...f.field('date')} /><TextArea label="Anything we should know?" optional rows={3} {...f.field('message')} />
          <ErrorNote>{f.formError}</ErrorNote><Button type="submit" full size="lg" busy={f.busy}>Send request</Button>
        </form>
      )}
    </Modal>
  )
}
