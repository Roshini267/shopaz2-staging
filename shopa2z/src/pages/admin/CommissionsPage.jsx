import { Percent, Plus } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Button } from '@/components/common/Button'
import { DataTable } from '@/components/common/DataTable'
import { LiveModeNotice } from '@/components/common/LiveModeNotice'
import { Modal } from '@/components/common/Modal'
import { Badge, EmptyState, ErrorNote, Skeleton } from '@/components/common/ui'
import { SelectField, TextField } from '@/components/forms/Fields'
import { DashHead } from '@/components/layout/DashboardLayout'
import { useToast } from '@/context/ToastContext'
import { usePageTitle } from '@/hooks/usePageTitle'
import { adminApi } from '@/services'
import { USE_MOCK } from '@/services/apiClient'
import { date, inr } from '@/utils/format'

export default function CommissionsPage() {
  usePageTitle('Commission management')
  const toast = useToast()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(!USE_MOCK)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ commissionType: 'PERCENTAGE', commissionValue: 5, seller: '', category: '', product: '', notes: '' })
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    if (USE_MOCK) return
    setLoading(true); setError('')
    try {
      const res = await adminApi.listCommissions()
      setRows(res.items || [])
    } catch (e) { setError(e.message) } finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError('')
    try {
      await adminApi.createCommission({
        commissionType: form.commissionType,
        commissionValue: Number(form.commissionValue),
        seller: form.seller || null,
        category: form.category || null,
        product: form.product || null,
        notes: form.notes,
      })
      toast.success('Commission rule created')
      setOpen(false); await load()
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  return (
    <>
      <DashHead title="Commissions" text="Precedence: Product rule > Seller rule > Category rule > Platform default.">
        {!USE_MOCK && <Button variant="gold" icon={Plus} onClick={() => setOpen(true)}>Add rule</Button>}
      </DashHead>
      {USE_MOCK ? <LiveModeNotice feature="Commission rules" /> : (
        <>
          <ErrorNote>{error}</ErrorNote>
          {loading ? <Skeleton rows={3} /> : rows.length ? (
            <DataTable
              rows={rows}
              columns={[
                { key: 'scope', label: 'Scope', render: (r) => <Badge tone={r.product ? 'purple' : r.seller ? 'blue' : 'gold'}>{r.product ? `Product: ${r.product.name}` : r.seller ? `Seller: ${r.seller.business || r.seller.fullName}` : r.category ? `Category: ${r.category.name}` : 'Global'}</Badge> },
                { key: 'value', label: 'Rate', align: 'right', render: (r) => r.commissionType === 'PERCENTAGE' ? `${r.commissionValue}%` : inr(r.commissionValue) },
                { key: 'effectiveFrom', label: 'Effective from', render: (r) => date(r.effectiveFrom) },
                { key: 'isActive', label: 'Status', render: (r) => <Badge tone={r.isActive ? 'green' : 'gray'}>{r.isActive ? 'Active' : 'Disabled'}</Badge> },
              ]}
              actions={(r) => (
                <Button size="sm" variant="outline" onClick={async () => { await adminApi.updateCommission(r.id, { isActive: !r.isActive }); toast.success('Rule updated'); await load() }}>
                  {r.isActive ? 'Disable' : 'Enable'}
                </Button>
              )}
            />
          ) : <EmptyState icon={Percent} title="No custom commission rules" text="Platform default commission applies until you add a rule." />}
        </>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title="Create commission rule">
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField id="c-type" label="Type" options={['PERCENTAGE', 'FIXED']} value={form.commissionType} onChange={(e) => setForm({ ...form, commissionType: e.target.value })} />
            <TextField id="c-val" label="Value" type="number" min="0" step="0.1" value={form.commissionValue} onChange={(e) => setForm({ ...form, commissionValue: e.target.value })} />
          </div>
          <TextField id="c-seller" label="Seller ID" optional value={form.seller} onChange={(e) => setForm({ ...form, seller: e.target.value })} />
          <TextField id="c-cat" label="Category ID" optional value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
          <TextField id="c-prod" label="Product ID" optional value={form.product} onChange={(e) => setForm({ ...form, product: e.target.value })} />
          <TextField id="c-notes" label="Notes" optional value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" busy={busy}>Save rule</Button></div>
        </form>
      </Modal>
    </>
  )
}
