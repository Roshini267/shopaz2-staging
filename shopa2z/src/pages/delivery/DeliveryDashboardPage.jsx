import { CircleCheck, KeyRound, MapPin, Package, Phone, Truck } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Button } from '@/components/common/Button'
import { ConfirmDialog, Modal } from '@/components/common/Modal'
import { Async, Badge, EmptyState, ErrorNote, Skeleton, StatCard, Status, Tabs } from '@/components/common/ui'
import { TextField } from '@/components/forms/Fields'
import { DashHead } from '@/components/layout/DashboardLayout'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useQuery } from '@/hooks/useQuery'
import { deliveryApi, orderService } from '@/services'
import { USE_MOCK } from '@/services/apiClient'
import { date } from '@/utils/format'

function LiveDeliveryDashboard({ user }) {
  const toast = useToast()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [otpModal, setOtpModal] = useState(null)
  const [otpCode, setOtpCode] = useState('')
  const [busy, setBusy] = useState('')

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const res = await deliveryApi.list()
      setRows(res.items || [])
    } catch (e) { setError(e.message) } finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const act = async (id, fn, msg) => {
    setBusy(id)
    try { await fn(); toast.success(msg); await load() } catch (e) { toast.error(e.message) } finally { setBusy('') }
  }

  const verify = async (e) => {
    e.preventDefault()
    setBusy(otpModal.id)
    try {
      await deliveryApi.verifyOtp(otpModal.id, otpCode)
      toast.success('OTP verified — delivery completed')
      setOtpModal(null); setOtpCode(''); await load()
    } catch (err) { toast.error(err.message) } finally { setBusy('') }
  }

  return (
    <>
      <DashHead title="My deliveries" text={`Hello ${user.name.split(' ')[0]}. Complete deliveries using customer OTP verification.`} />
      <ErrorNote>{error}</ErrorNote>
      {loading ? <Skeleton rows={3} /> : rows.length ? (
        <ul className="space-y-4">
          {rows.map((d) => (
            <li key={d.id} className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <b className="num">{d.order?.orderNumber || d.id}</b>
                <Badge>{d.deliveryStatus}</Badge>
              </div>
              <p className="mt-2 text-sm text-sub">{d.deliveryAddress?.name} — {d.deliveryAddress?.line}, {d.deliveryAddress?.city} {d.deliveryAddress?.pincode}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {d.deliveryStatus === 'ASSIGNED' && <Button size="sm" variant="gold" busy={busy === d.id} onClick={() => act(d.id, () => deliveryApi.accept(d.id), 'Delivery accepted')}>Accept</Button>}
                {d.deliveryStatus === 'ACCEPTED' && <Button size="sm" busy={busy === d.id} onClick={() => act(d.id, () => deliveryApi.pickup(d.id), 'Pickup confirmed')}>Confirm pickup</Button>}
                {['PICKED_UP', 'IN_TRANSIT'].includes(d.deliveryStatus) && <Button size="sm" busy={busy === d.id} onClick={() => act(d.id, () => deliveryApi.setStatus(d.id, 'OUT_FOR_DELIVERY'), 'Marked out for delivery')}>Start delivery</Button>}
                {d.deliveryStatus === 'OUT_FOR_DELIVERY' && (
                  <>
                    <Button size="sm" variant="outline" busy={busy === d.id} onClick={() => act(d.id, () => deliveryApi.generateOtp(d.id), 'OTP generated')}>Send OTP</Button>
                    <Button size="sm" variant="green" icon={KeyRound} onClick={() => { setOtpModal(d); setOtpCode('') }}>Verify OTP</Button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : <EmptyState icon={Truck} title="No assigned deliveries yet" />}
      <Modal open={!!otpModal} onClose={() => setOtpModal(null)} title="Verify delivery OTP">
        <form onSubmit={verify} className="space-y-4">
          <TextField id="del-otp" label="6-digit customer OTP" inputMode="numeric" maxLength={6} required value={otpCode} onChange={(e) => setOtpCode(e.target.value)} />
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setOtpModal(null)}>Cancel</Button><Button type="submit" variant="green" busy={busy === otpModal?.id}>Confirm delivery</Button></div>
        </form>
      </Modal>
    </>
  )
}

export default function DeliveryDashboardPage() {
  usePageTitle('My deliveries')
  const { user } = useAuth()
  const toast = useToast()
  const [tab, setTab] = useState('active')
  const [confirm, setConfirm] = useState(null)
  const [busy, setBusy] = useState('')
  const q = useQuery(() => orderService.list({ deliveryPartnerId: user.id }).then((r) => r.sort((a, b) => new Date(b.date) - new Date(a.date))), [user.id], ['orders'])
  const move = async (o, s, msg) => { setBusy(o.id); try { await orderService.setStatus(o.id, s); toast.success(msg) } catch (e) { toast.error(e.message) } setBusy(''); setConfirm(null) }

  if (!USE_MOCK) return <LiveDeliveryDashboard user={user} />

  return (
    <>
      <DashHead title="My deliveries" text={`Hello ${user.name.split(' ')[0]}. Update each stop as you go.`} />
      <Async query={q}>
        {(orders) => {
          const pick = orders.filter((o) => o.status === 'Shipped'), out = orders.filter((o) => o.status === 'Out for delivery'), done = orders.filter((o) => o.status === 'Delivered')
          const list = tab === 'active' ? [...out, ...pick] : done
          return (
            <>
              <div className="mb-5 grid gap-4 sm:grid-cols-3"><StatCard icon={Package} label="To pick up" value={pick.length} tone="gold" /><StatCard icon={Truck} label="Out for delivery" value={out.length} tone="purple" /><StatCard icon={CircleCheck} label="Delivered" value={done.length} /></div>
              <Tabs label="Deliveries" value={tab} onChange={setTab} tabs={[{ id: 'active', label: 'To do', count: pick.length + out.length }, { id: 'done', label: 'Delivered', count: done.length }]} />
              <ul className="mt-4 space-y-4">{list.map((o) => <li key={o.id} className="card p-5"><div className="flex flex-wrap items-center justify-between gap-2"><b className="num">{o.id}</b><Status value={o.status} /></div><div className="mt-3 grid gap-4 sm:grid-cols-2"><p><span className="block text-sm text-sub">Pick up from</span><b>{o.sellerName}</b><br />{o.items.map((i) => `${i.name} (${i.qty})`).join(', ')}</p><p><span className="block text-sm text-sub">Deliver to</span><b>{o.address.name}</b><br /><span className="flex items-start gap-1.5"><MapPin className="mt-1 size-4 shrink-0 text-fresh" />{o.address.line}, {o.address.city} {o.address.pincode}</span><span className="num flex items-center gap-1.5"><Phone className="size-4 text-fresh" />{o.address.phone}</span></p></div><div className="mt-4 flex flex-wrap items-center gap-3">{o.status === 'Shipped' && <Button variant="gold" busy={busy === o.id} icon={Truck} onClick={() => move(o, 'Out for delivery', 'Marked as out for delivery')}>Picked up, start delivery</Button>}{o.status === 'Out for delivery' && <Button variant="green" icon={CircleCheck} onClick={() => setConfirm(o)}>Mark as delivered</Button>}{o.status === 'Delivered' && <span className="text-sm text-sub">Ordered {date(o.date)}</span>}</div></li>)}</ul>
              {!list.length && <EmptyState icon={Truck} title={tab === 'active' ? 'No deliveries waiting' : 'Nothing delivered yet'} text={tab === 'active' ? 'Orders show here once a farmer or seller hands them over.' : undefined} className="mt-4" />}
              <ConfirmDialog open={!!confirm} onClose={() => setConfirm(null)} title="Has the customer received it?" text={confirm && `${confirm.address.name}, ${confirm.address.line}`} confirm="Yes, delivered" cancel="Not yet" busy={busy === confirm?.id} onConfirm={() => move(confirm, 'Delivered', 'Delivered. The seller payment is now pending.')} />
            </>
          )
        }}
      </Async>
    </>
  )
}
