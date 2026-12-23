import { RotateCcw } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Button } from '@/components/common/Button'
import { DataTable } from '@/components/common/DataTable'
import { LiveModeNotice } from '@/components/common/LiveModeNotice'
import { Modal } from '@/components/common/Modal'
import { Badge, EmptyState, ErrorNote, Skeleton } from '@/components/common/ui'
import { SelectField, TextArea } from '@/components/forms/Fields'
import { DashHead } from '@/components/layout/DashboardLayout'
import { useToast } from '@/context/ToastContext'
import { usePageTitle } from '@/hooks/usePageTitle'
import { returnApi } from '@/services'
import { USE_MOCK } from '@/services/apiClient'
import { date, inr } from '@/utils/format'

const CONDITIONS = ['RESTOCKABLE', 'DAMAGED', 'DEFECTIVE', 'MISSING_PARTS']

export default function SellerReturnsPage() {
  usePageTitle('Seller returns')
  const toast = useToast()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(!USE_MOCK)
  const [error, setError] = useState('')
  const [inspect, setInspect] = useState(null)
  const [condition, setCondition] = useState('RESTOCKABLE')
  const [remarks, setRemarks] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    if (USE_MOCK) return
    setLoading(true); setError('')
    try {
      const res = await returnApi.list()
      setRows(res.items || [])
    } catch (e) { setError(e.message) } finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const decide = async (r, ok) => {
    try {
      if (ok) await returnApi.approve(r.id, { remarks: 'Approved by seller' })
      else await returnApi.reject(r.id, 'Rejected after review')
      toast.success(ok ? 'Return approved' : 'Return rejected')
      await load()
    } catch (e) { toast.error(e.message) }
  }

  const doInspect = async (e) => {
    e.preventDefault(); setBusy(true)
    try {
      await returnApi.inspect(inspect.id, { condition, remarks, approveRefund: true })
      toast.success(condition === 'RESTOCKABLE' ? 'Inspected & restocked' : 'Inspected (not restocked)')
      setInspect(null); await load()
    } catch (err) { toast.error(err.message) } finally { setBusy(false) }
  }

  return (
    <>
      <DashHead title="Returns" text="Review customer return requests, inspect received items, and control restocking." />
      {USE_MOCK ? <LiveModeNotice feature="Seller return inspection" /> : (
        <>
          <ErrorNote>{error}</ErrorNote>
          {loading ? <Skeleton rows={3} /> : rows.length ? (
            <DataTable
              rows={rows}
              columns={[
                { key: 'item', label: 'Item', render: (r) => <b>{r.orderItem?.name}</b> },
                { key: 'returnReason', label: 'Reason' },
                { key: 'refundAmount', label: 'Amount', align: 'right', render: (r) => inr(r.refundAmount) },
                { key: 'returnStatus', label: 'Status', render: (r) => <Badge>{r.returnStatus}</Badge> },
                { key: 'createdAt', label: 'Requested', render: (r) => date(r.createdAt) },
              ]}
              actions={(r) => (
                <>
                  {r.returnStatus === 'REQUESTED' && (
                    <>
                      <Button size="sm" variant="green" onClick={() => decide(r, true)}>Approve</Button>
                      <Button size="sm" variant="outline" onClick={() => decide(r, false)}>Reject</Button>
                    </>
                  )}
                  {['PICKED_UP', 'RECEIVED_BY_SELLER', 'INSPECTION'].includes(r.returnStatus) && (
                    <Button size="sm" variant="gold" onClick={() => { setInspect(r); setCondition('RESTOCKABLE'); setRemarks('') }}>Inspect</Button>
                  )}
                </>
              )}
            />
          ) : <EmptyState icon={RotateCcw} title="No return requests yet" />}
        </>
      )}
      <Modal open={!!inspect} onClose={() => setInspect(null)} title={`Inspect ${inspect?.orderItem?.name || ''}`}>
        <form onSubmit={doInspect} className="space-y-4">
          <SelectField id="ins-cond" label="Item condition" options={CONDITIONS} value={condition} onChange={(e) => setCondition(e.target.value)} hint="Only RESTOCKABLE items are added back to available inventory." />
          <TextArea id="ins-rem" label="Inspection remarks" optional rows={3} value={remarks} onChange={(e) => setRemarks(e.target.value)} />
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setInspect(null)}>Cancel</Button><Button type="submit" busy={busy}>Submit inspection</Button></div>
        </form>
      </Modal>
    </>
  )
}
