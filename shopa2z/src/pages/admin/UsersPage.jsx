import { useState } from 'react'
import { Button } from '@/components/common/Button'
import { DataTable } from '@/components/common/DataTable'
import { ConfirmDialog, Modal } from '@/components/common/Modal'
import { Async, Badge, DetailList, Status, Tabs } from '@/components/common/ui'
import { SelectField } from '@/components/forms/Fields'
import { DashHead } from '@/components/layout/DashboardLayout'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useQuery } from '@/hooks/useQuery'
import { userService } from '@/services'
import { date } from '@/utils/format'
import { ROLES, canChangeRole, canManage } from '@/utils/roles'

export default function UsersPage() {
  usePageTitle('Users')
  const { user: me } = useAuth()
  const toast = useToast()
  const [tab, setTab] = useState('all')
  const [view, setView] = useState(null)
  const [act, setAct] = useState(null)
  const q = useQuery(() => userService.list(), [], ['users'])
  const setStatus = async () => { const status = act.status === 'Active' ? 'Suspended' : 'Active'; await userService.update(act.id, { status }); toast.success(`${act.name} is now ${status.toLowerCase()}`); setAct(null) }
  const shown = view && q.data?.find((u) => u.id === view)
  return (
    <>
      <DashHead title="User management" text={me.role === 'superadmin' ? 'You can change roles and manage admins.' : 'Only a super admin can change roles or manage admins.'} />
      <Async query={q}>
        {(users) => (
          <>
            <Tabs label="Role" value={tab} onChange={setTab} tabs={[{ id: 'all', label: 'All', count: users.length }, ...Object.entries(ROLES).map(([id, r]) => ({ id, label: r.label, count: users.filter((u) => u.role === id).length }))]} />
            <div className="mt-4"><DataTable rows={users.filter((u) => tab === 'all' || u.role === tab)} search={(u) => `${u.name} ${u.email} ${u.phone}`} columns={[{ key: 'name', label: 'Name', render: (u) => <span><b>{u.name}</b><span className="block text-sm font-normal text-sub">{u.email}</span></span> }, { key: 'phone', label: 'Mobile' }, { key: 'role', label: 'Role', render: (u) => <Badge>{ROLES[u.role].label}</Badge> }, { key: 'joined', label: 'Joined', render: (u) => date(u.joined) }, { key: 'status', label: 'Status', render: (u) => <Status value={u.status} /> }]} actions={(u) => <><Button size="sm" variant="outline" onClick={() => setView(u.id)}>Profile</Button>{canManage(me, u) && <Button size="sm" variant="ghost" onClick={() => setAct(u)}>{u.status === 'Active' ? 'Suspend' : 'Restore'}</Button>}</>} /></div>
          </>
        )}
      </Async>
      <Modal open={!!shown} onClose={() => setView(null)} title={shown?.name ?? ''}>{shown && <><DetailList items={{ ID: shown.id, Email: shown.email, Mobile: shown.phone, Joined: date(shown.joined), Status: shown.status, ...(shown.business ? { Business: shown.business } : {}), ...(shown.village ? { Village: shown.village } : {}), 'Saved addresses': shown.addresses?.length ?? 0 }} />{canChangeRole(me, shown) ? <SelectField id="role" label="Role" className="mt-4" value={shown.role} options={Object.entries(ROLES).map(([id, r]) => ({ id, name: r.label }))} onChange={async (e) => { await userService.update(shown.id, { role: e.target.value }); toast.success('Role changed') }} /> : <p className="mt-4 text-sm text-sub">Role: <b className="text-ink">{ROLES[shown.role].label}</b></p>}</>}</Modal>
      <ConfirmDialog open={!!act} onClose={() => setAct(null)} onConfirm={setStatus} danger={act?.status === 'Active'} title={act?.status === 'Active' ? `Suspend ${act?.name}?` : `Restore ${act?.name}?`} text={act?.status === 'Active' ? 'They will be logged out and cannot log in until restored.' : 'They will be able to log in again.'} confirm={act?.status === 'Active' ? 'Suspend account' : 'Restore account'} />
    </>
  )
}
