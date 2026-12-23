import { Wallet } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Button } from '@/components/common/Button'
import { DataTable } from '@/components/common/DataTable'
import { LiveModeNotice } from '@/components/common/LiveModeNotice'
import { Badge, DemoNote, EmptyState, ErrorNote, Skeleton, Tabs } from '@/components/common/ui'
import { DashHead } from '@/components/layout/DashboardLayout'
import { useToast } from '@/context/ToastContext'
import { usePageTitle } from '@/hooks/usePageTitle'
import { adminApi } from '@/services'
import { USE_MOCK } from '@/services/apiClient'
import { date, inr } from '@/utils/format'

const STATUSES = ['ALL', 'PENDING', 'APPROVED', 'PROCESSING', 'COMPLETED', 'ON_HOLD', 'FAILED']

export default function PayoutsPage() {
  usePageTitle('Seller payouts')
  const toast = useToast()
  const [rows, setRows] = useState([])
  const [tab, setTab] = useState('ALL')
  const [loading, setLoading] = useState(!USE_MOCK)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (USE_MOCK) return
    setLoading(true); setError('')
    try {
      const res = await adminApi.listPayouts(tab === 'ALL' ? undefined : { status: tab })
      setRows(res.items || [])
    } catch (e) { setError(e.message) } finally { setLoading(false) }
  }, [tab])

  useEffect(() => { load() }, [load])

  const advance = async (p, status) => {
    try {
      await adminApi.setPayoutStatus(p.id, { status })
      toast.success(`Payout marked ${status.toLowerCase()} (demo ledger)`)
      await load()
    } catch (e) { toast.error(e.message) }
  }

  return (
    <>
      <DashHead title="Seller Payouts" text="Track commission-adjusted settlement balances and payout records." />
      {USE_MOCK ? <LiveModeNotice feature="Seller payouts" /> : (
        <>
          <DemoNote className="mb-4">Demo settlement ledger only. No real bank transfers are executed.</DemoNote>
          <Tabs label="Payout status" value={tab} onChange={setTab} tabs={STATUSES.map((s) => ({ id: s, label: s }))} />
          <div className="mt-4"><ErrorNote>{error}</ErrorNote></div>
          {loading ? <Skeleton rows={3} /> : rows.length ? (
            <DataTable
              rows={rows}
              columns={[
                { key: 'seller', label: 'Seller', render: (p) => <b>{p.seller?.business || p.seller?.fullName || p.seller}</b> },
                { key: 'transactionReference', label: 'Reference' },
                { key: 'grossAmount', label: 'Gross', align: 'right', render: (p) => inr(p.grossAmount) },
                { key: 'commissionAmount', label: 'Commission', align: 'right', render: (p) => `− ${inr(p.commissionAmount)}` },
                { key: 'netPayable', label: 'Net payable', align: 'right', render: (p) => <b>{inr(p.netPayable)}</b> },
                { key: 'payoutStatus', label: 'Status', render: (p) => <Badge tone={p.payoutStatus === 'COMPLETED' ? 'green' : p.payoutStatus === 'FAILED' ? 'red' : 'gold'}>{p.payoutStatus}</Badge> },
                { key: 'createdAt', label: 'Date', render: (p) => date(p.createdAt) },
              ]}
              actions={(p) => (
                <>
                  {p.payoutStatus === 'PENDING' && <Button size="sm" variant="green" onClick={() => advance(p, 'APPROVED')}>Approve</Button>}
                  {p.payoutStatus === 'APPROVED' && <Button size="sm" variant="outline" onClick={() => advance(p, 'COMPLETED')}>Complete (demo)</Button>}
                </>
              )}
            />
          ) : <EmptyState icon={Wallet} title="No payouts found" className="mt-4" />}
        </>
      )}
    </>
  )
}
