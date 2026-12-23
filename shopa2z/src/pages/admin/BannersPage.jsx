import { ImagePlus, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Button } from '@/components/common/Button'
import { DataTable } from '@/components/common/DataTable'
import { LiveModeNotice } from '@/components/common/LiveModeNotice'
import { ConfirmDialog, Modal } from '@/components/common/Modal'
import { Badge, EmptyState, ErrorNote, Skeleton } from '@/components/common/ui'
import { Checkbox, SelectField, TextArea, TextField } from '@/components/forms/Fields'
import { DashHead } from '@/components/layout/DashboardLayout'
import { useToast } from '@/context/ToastContext'
import { usePageTitle } from '@/hooks/usePageTitle'
import { adminApi } from '@/services'
import { USE_MOCK } from '@/services/apiClient'
import { date } from '@/utils/format'

const PLACEMENTS = ['HERO', 'PROMO', 'CATEGORY', 'CAMPAIGN', 'SPECIAL_OFFER']
const BLANK = { title: '', description: '', image: '', targetUrl: '/', placement: 'HERO', startDate: '', endDate: '', displayOrder: 0, isActive: true }

export default function BannersPage() {
  usePageTitle('Banner management')
  const toast = useToast()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(!USE_MOCK)
  const [error, setError] = useState('')
  const [edit, setEdit] = useState(null)
  const [drop, setDrop] = useState(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    if (USE_MOCK) return
    setLoading(true); setError('')
    try {
      const res = await adminApi.listBanners()
      setRows(res.items || [])
    } catch (e) { setError(e.message) } finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const save = async (e) => {
    e.preventDefault(); setBusy(true); setError('')
    try {
      const body = { ...edit, displayOrder: Number(edit.displayOrder) || 0, startDate: edit.startDate || null, endDate: edit.endDate || null }
      if (edit.id) await adminApi.updateBanner(edit.id, body)
      else await adminApi.createBanner(body)
      toast.success(edit.id ? 'Banner updated' : 'Banner created')
      setEdit(null); await load()
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  return (
    <>
      <DashHead title="Banners" text="Create, schedule, and order homepage and campaign banners.">
        {!USE_MOCK && <Button variant="gold" icon={ImagePlus} onClick={() => setEdit({ ...BLANK })}>Add banner</Button>}
      </DashHead>
      {USE_MOCK ? <LiveModeNotice feature="Banner management" /> : (
        <>
          <ErrorNote>{error}</ErrorNote>
          {loading ? <Skeleton rows={3} /> : rows.length ? (
            <DataTable
              rows={rows}
              search={(b) => `${b.title} ${b.placement}`}
              columns={[
                { key: 'title', label: 'Banner', render: (b) => <span className="flex items-center gap-3"><img src={b.image} alt="" className="h-10 w-16 rounded-lg border border-line object-cover" /><span><b>{b.title}</b><span className="block text-xs text-sub">{b.targetUrl}</span></span></span> },
                { key: 'placement', label: 'Placement', render: (b) => <Badge>{b.placement}</Badge> },
                { key: 'schedule', label: 'Schedule', render: (b) => (b.startDate || b.endDate) ? `${b.startDate ? date(b.startDate) : 'Now'} → ${b.endDate ? date(b.endDate) : 'Open'}` : 'Always on' },
                { key: 'displayOrder', label: 'Order', align: 'right' },
                { key: 'isActive', label: 'Active', render: (b) => <Badge tone={b.isActive ? 'green' : 'gray'}>{b.isActive ? 'Active' : 'Inactive'}</Badge> },
              ]}
              actions={(b) => (
                <>
                  <Button size="sm" variant="outline" onClick={() => setEdit({ ...b, startDate: b.startDate?.slice(0, 10) || '', endDate: b.endDate?.slice(0, 10) || '' })}>Edit</Button>
                  <Button size="sm" variant="ghost" icon={Trash2} aria-label={`Delete ${b.title}`} onClick={() => setDrop(b)} />
                </>
              )}
            />
          ) : <EmptyState icon={ImagePlus} title="No banners yet" action={<Button onClick={() => setEdit({ ...BLANK })}>Create banner</Button>} />}
        </>
      )}
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit banner' : 'Create banner'} wide>
        {edit && (
          <form onSubmit={save} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField id="b-title" label="Title" required value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} />
              <SelectField id="b-place" label="Placement" options={PLACEMENTS} value={edit.placement} onChange={(e) => setEdit({ ...edit, placement: e.target.value })} />
              <TextField id="b-img" label="Image URL" required value={edit.image} onChange={(e) => setEdit({ ...edit, image: e.target.value })} />
              <TextField id="b-url" label="Target URL" value={edit.targetUrl} onChange={(e) => setEdit({ ...edit, targetUrl: e.target.value })} />
              <TextField id="b-start" label="Start date" optional type="date" value={edit.startDate} onChange={(e) => setEdit({ ...edit, startDate: e.target.value })} />
              <TextField id="b-end" label="End date" optional type="date" value={edit.endDate} onChange={(e) => setEdit({ ...edit, endDate: e.target.value })} />
              <TextField id="b-order" label="Display order" type="number" value={edit.displayOrder} onChange={(e) => setEdit({ ...edit, displayOrder: e.target.value })} />
            </div>
            <TextArea id="b-desc" label="Description" optional rows={2} value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} />
            <Checkbox id="b-active" label="Banner is active" value={edit.isActive} onChange={(e) => setEdit({ ...edit, isActive: e.target.checked })} />
            <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setEdit(null)}>Cancel</Button><Button type="submit" busy={busy}>Save banner</Button></div>
          </form>
        )}
      </Modal>
      <ConfirmDialog open={!!drop} onClose={() => setDrop(null)} danger title={`Delete "${drop?.title}"?`} text="This removes the banner immediately." confirm="Delete" onConfirm={async () => { await adminApi.deleteBanner(drop.id); setDrop(null); toast.success('Banner deleted'); await load() }} />
    </>
  )
}
