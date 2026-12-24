import { Bell, CreditCard, LogOut, MapPin, Pencil, Plus, Settings, Trash2, User } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { ConfirmDialog, Modal } from '@/components/common/Modal'
import { Async, Badge, DemoNote, EmptyState, ErrorNote, Tabs } from '@/components/common/ui'
import { AddressForm } from '@/components/forms/AddressForm'
import { Checkbox, PasswordField, SelectField, TextField } from '@/components/forms/Fields'
import { DashHead } from '@/components/layout/DashboardLayout'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { useForm } from '@/hooks/useForm'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useQuery } from '@/hooks/useQuery'
import { authService, notificationService } from '@/services'
import { USE_MOCK } from '@/services/apiClient'
import { dateTime, date } from '@/utils/format'
import { ROLES } from '@/utils/roles'
import { email, password, phone, required } from '@/utils/validate'

const Panel = ({ icon: Icon, title, children, action }) => <section className="card p-5 sm:p-6"><div className="mb-5 flex items-center gap-3"><Icon className="size-6 text-fresh" /><h2 className="flex-1 text-xl">{title}</h2>{action}</div>{children}</section>

function Profile() {
  const { user, updateProfile } = useAuth()
  const toast = useToast()
  const f = useForm({ name: user.name, email: user.email, phone: user.phone, dob: user.dob ?? '', gender: user.gender ?? '' }, { name: required('your full name'), email, phone })
  return (
    <Panel icon={User} title="Personal details" action={<Badge tone="green">{ROLES[user.role].label}</Badge>}>
      <form noValidate onSubmit={f.submit(async (v) => { await updateProfile(v); toast.success('Profile updated') })} className="grid gap-4 sm:grid-cols-2">
        <TextField label="Full name" autoComplete="name" {...f.field('name')} /><TextField label="Email" type="email" autoComplete="email" {...f.field('email')} /><TextField label="Mobile number" inputMode="numeric" maxLength={10} {...f.field('phone')} /><TextField label="Date of birth" optional type="date" {...f.field('dob')} />
        <SelectField label="Gender" optional placeholder="Prefer not to say" options={['Female', 'Male', 'Other']} {...f.field('gender')} />
        <div className="sm:col-span-2"><ErrorNote>{f.formError}</ErrorNote></div>
        <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2"><p className="text-sm text-sub">Member since {date(user.joined)}</p><Button type="submit" busy={f.busy}>Save changes</Button></div>
      </form>
    </Panel>
  )
}

function Addresses() {
  const { user, updateProfile } = useAuth()
  const [edit, setEdit] = useState(null)
  const [drop, setDrop] = useState(null)
  const list = user.addresses ?? []
  const save = async (a) => { const has = list.some((x) => x.id === a.id); await updateProfile({ addresses: has ? list.map((x) => (x.id === a.id ? a : x)) : [...list, { ...a, isDefault: !list.length }] }); setEdit(null) }
  const remove = async () => { const rest = list.filter((x) => x.id !== drop.id); if (drop.isDefault && rest[0]) rest[0] = { ...rest[0], isDefault: true }; await updateProfile({ addresses: rest }); setDrop(null) }
  return (
    <Panel icon={MapPin} title="Addresses" action={<Button size="sm" icon={Plus} onClick={() => setEdit({})}>Add address</Button>}>
      {list.length ? <ul className="grid gap-4 sm:grid-cols-2">{list.map((a) => <li key={a.id} className="rounded-xl border border-line p-4"><div className="flex items-center gap-2"><b>{a.label}</b>{a.isDefault && <Badge tone="gold">Default</Badge>}</div><p className="mt-1.5 text-[15px]">{a.name}, {a.phone}<br />{a.line}, {a.city}<br />{a.state} {a.pincode}</p><div className="mt-3 flex flex-wrap gap-1"><Button size="sm" variant="ghost" icon={Pencil} onClick={() => setEdit(a)}>Edit</Button><Button size="sm" variant="ghost" icon={Trash2} onClick={() => setDrop(a)}>Delete</Button>{!a.isDefault && <Button size="sm" variant="ghost" onClick={() => updateProfile({ addresses: list.map((x) => ({ ...x, isDefault: x.id === a.id })) })}>Make default</Button>}</div></li>)}</ul> : <p className="text-sub">No saved addresses. Add one to check out faster.</p>}
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit address' : 'Add address'} wide><AddressForm user={user} initial={edit?.id ? edit : undefined} onSave={save} onCancel={() => setEdit(null)} /></Modal>
      <ConfirmDialog open={!!drop} onClose={() => setDrop(null)} onConfirm={remove} title="Delete this address?" text={drop && `${drop.line}, ${drop.city}`} confirm="Delete address" danger />
    </Panel>
  )
}

function Payments() {
  const { user, updateProfile } = useAuth()
  const toast = useToast()
  const f = useForm({ method: user.prefs?.method ?? 'upi', upi: user.prefs?.upi ?? '' }, { upi: (v) => (!v || /^[\w.-]{2,}@[a-zA-Z]{2,}$/.test(v) ? '' : 'Enter a UPI ID like name@demo') })
  return (
    <Panel icon={CreditCard} title="Payment preferences">
      <form noValidate onSubmit={f.submit(async (v) => { await updateProfile({ prefs: { ...user.prefs, ...v } }); toast.success('Payment preferences saved') })} className="grid gap-4 sm:grid-cols-2">
        <SelectField label="Preferred method" options={[{ id: 'upi', name: 'UPI' }, { id: 'card', name: 'Card' }, { id: 'netbanking', name: 'Net banking' }, { id: 'wallet', name: 'Wallet' }]} {...f.field('method')} /><TextField label="UPI ID" optional hint="Fills in for you at payment" {...f.field('upi')} />
        <DemoNote className="sm:col-span-2">Cards are never stored here. A payment gateway will handle saved cards later.</DemoNote><div className="flex justify-end sm:col-span-2"><Button type="submit" busy={f.busy}>Save preferences</Button></div>
      </form>
    </Panel>
  )
}

function Notifications() {
  const { user } = useAuth()
  const q = useQuery(() => notificationService.list({ userId: user.id }), [user.id], ['notifications'])
  return (
    <Panel icon={Bell} title="Notifications" action={q.data?.some((n) => !n.read) && <Button size="sm" variant="outline" onClick={() => notificationService.markAllRead(user.id)}>Mark all as read</Button>}>
      <Async query={q} empty={<p className="text-sub">You are all caught up.</p>}>{(list) => <ul className="divide-y divide-line">{list.map((n) => <li key={n.id}><Link to={n.to} onClick={() => !n.read && notificationService.update(n.id, { read: true })} className="flex gap-3 rounded-lg px-1 py-3.5 hover:bg-ivory"><span className={`mt-2 size-2.5 shrink-0 rounded-full ${n.read ? 'bg-line' : 'bg-badge'}`} /><span className="flex-1"><span className={n.read ? 'font-medium' : 'font-bold'}>{n.title}{!n.read && <span className="sr-only"> (new)</span>}</span><span className="block text-sm text-sub">{n.body}</span></span><span className="text-sm whitespace-nowrap text-sub">{dateTime(n.date)}</span></Link></li>)}</ul>}</Async>
    </Panel>
  )
}

function AccountSettings() {
  const { user, updateProfile } = useAuth()
  const toast = useToast()
  const prefs = user.prefs ?? {}
  const flip = (k) => async () => { await updateProfile({ prefs: { ...prefs, [k]: !prefs[k] } }); toast.success('Setting saved') }
  const f = useForm({ current: '', password: '' }, { current: required('your current password'), password })
  return (
    <div className="space-y-5">
      <Panel icon={Settings} title="Account settings"><div className="space-y-4"><Checkbox label="Order and delivery updates" value={prefs.orderAlerts} onChange={flip('orderAlerts')} /><Checkbox label="Offers and deals" value={prefs.offers} onChange={flip('offers')} /><Checkbox label="Price drops on my wishlist" value={prefs.priceDrops} onChange={flip('priceDrops')} /></div></Panel>
      <Panel icon={Settings} title="Change password">
        {USE_MOCK ? (
          <form noValidate onSubmit={f.submit(async (v) => { await authService.login({ identifier: user.email, password: v.current }).catch(() => { throw new Error('Your current password is not correct') }); await authService.resetPassword(user.email, v.password); f.reset(); toast.success('Password changed') })} className="grid gap-4 sm:grid-cols-2"><PasswordField label="Current password" autoComplete="current-password" {...f.field('current')} /><PasswordField label="New password" autoComplete="new-password" {...f.field('password')} /><div className="sm:col-span-2"><ErrorNote>{f.formError}</ErrorNote></div><div className="flex justify-end sm:col-span-2"><Button type="submit" busy={f.busy}>Change password</Button></div></form>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-sub">Use the secure password reset flow to update your account password.</p>
            <Button to="/forgot-password" variant="outline">Reset password</Button>
          </div>
        )}
      </Panel>
      <div className="card flex flex-wrap items-center justify-between gap-4 p-5"><p>Finished for now?</p><Button to="/logout" variant="outline" icon={LogOut}>Log out</Button></div>
    </div>
  )
}

const tabs = { profile: ['Profile', Profile], addresses: ['Addresses', Addresses], payments: ['Payment preferences', Payments], notifications: ['Notifications', Notifications], settings: ['Settings', AccountSettings] }
export default function AccountPage() {
  usePageTitle('My account')
  const [params, setParams] = useSearchParams()
  const tab = tabs[params.get('tab')] ? params.get('tab') : 'profile'
  const Body = tabs[tab][1]
  return <><DashHead title="My Account" text="Your details, addresses and settings." /><Tabs label="Account sections" value={tab} onChange={(t) => setParams({ tab: t })} tabs={Object.entries(tabs).map(([id, [label]]) => ({ id, label }))} /><div className="mt-4"><Body /></div>{!Body && <EmptyState title="Not found" />}</>
}
