import { Hourglass, IndianRupee, Percent, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/common/Button'
import { DataTable } from '@/components/common/DataTable'
import { Async, DemoNote, StatCard, Status, Tabs } from '@/components/common/ui'
import { DashHead } from '@/components/layout/DashboardLayout'
import { useToast } from '@/context/ToastContext'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useQuery } from '@/hooks/useQuery'
import { RETURN_FLOW, orderService, returnService, settlementService } from '@/services'
import { date, inr, inrShort } from '@/utils/format'

const col = (key, label, render, align) => ({ key, label, render, align })
export default function PaymentsPage() {
  usePageTitle('Payments and settlements')
  const toast = useToast()
  const [tab, setTab] = useState('transactions')
  const q = useQuery(async () => { const [orders, settlements, returns] = await Promise.all([orderService.list(), settlementService.list(), returnService.list()]); return { orders: orders.sort((a, b) => new Date(b.date) - new Date(a.date)), settlements, returns } }, [], ['orders', 'settlements', 'returns'])
  const next = (r) => RETURN_FLOW[RETURN_FLOW.indexOf(r.status) + 1]
  const verb = { Approved: 'Approve', 'Picked up': 'Mark picked up', Refunded: 'Refund (demo)' }
  return (
    <>
      <DashHead title="Payments & settlements" />
      <DemoNote className="mb-5">Demo records. No money moves through this page.</DemoNote>
      <Async query={q}>
        {({ orders, settlements, returns }) => {
          const sum = (rows, k) => rows.reduce((s, r) => s + r[k], 0)
          return (
            <>
              <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard icon={IndianRupee} label="Payments received" value={inrShort(sum(orders.filter((o) => o.payment.status === 'Paid'), 'total'))} /><StatCard icon={Hourglass} label="Settlements pending" value={inrShort(sum(settlements.filter((s) => s.status === 'Pending'), 'amount'))} tone="gold" /><StatCard icon={Percent} label="Platform fees" value={inrShort(sum(settlements, 'fee'))} tone="blue" /><StatCard icon={RotateCcw} label="Refunded" value={inrShort(sum(orders.filter((o) => o.payment.status === 'Refunded'), 'total') + sum(returns.filter((r) => r.status === 'Refunded'), 'amount'))} tone="purple" /></div>
              <Tabs label="Records" value={tab} onChange={setTab} tabs={[{ id: 'transactions', label: 'Transactions', count: orders.length }, { id: 'settlements', label: 'Settlements', count: settlements.length }, { id: 'refunds', label: 'Returns and refunds', count: returns.length }]} />
              <div className="mt-4" key={tab}>
                {tab === 'transactions' && <DataTable rows={orders} search={(o) => `${o.id} ${o.customerName} ${o.payment.ref}`} columns={[col('ref', 'Reference', (o) => <b className="num">{o.payment.ref}</b>), col('id', 'Order'), col('customerName', 'Customer'), col('method', 'Method', (o) => o.payment.method), col('date', 'Date', (o) => date(o.date)), col('total', 'Amount', (o) => inr(o.total), 'right'), col('status', 'Status', (o) => <Status value={o.payment.status} />)]} />}
                {tab === 'settlements' && <DataTable rows={settlements} search={(s) => `${s.payeeName} ${s.orderId}`} columns={[col('payeeName', 'Paid to', (s) => <b>{s.payeeName}</b>), col('orderId', 'Order'), col('gross', 'Sale', (s) => inr(s.gross), 'right'), col('fee', 'Fee', (s) => inr(s.fee), 'right'), col('amount', 'Net', (s) => <b>{inr(s.amount)}</b>, 'right'), col('status', 'Status', (s) => <Status value={s.status} />)]} actions={(s) => s.status === 'Pending' && <Button size="sm" variant="green" onClick={async () => { await settlementService.update(s.id, { status: 'Paid' }); toast.success(`Marked as paid to ${s.payeeName} (demo)`) }}>Mark paid</Button>} />}
                {tab === 'refunds' && <DataTable rows={returns} empty="No return requests" columns={[col('productName', 'Item', (r) => <b>{r.productName}</b>), col('customerName', 'Customer'), col('reason', 'Reason'), col('amount', 'Refund', (r) => inr(r.amount), 'right'), col('status', 'Status', (r) => <Status value={r.status} />)]} actions={(r) => !['Refunded', 'Rejected'].includes(r.status) && <><Button size="sm" variant="green" onClick={async () => { const s = next(r); await returnService.setStatus(r.id, s); toast.success(`${r.productName}: ${s.toLowerCase()}`) }}>{verb[next(r)]}</Button>{r.status === 'Requested' && <Button size="sm" variant="ghost" onClick={async () => { await returnService.setStatus(r.id, 'Rejected'); toast.success('Return rejected') }}>Reject</Button>}</>} />}
              </div>
            </>
          )
        }}
      </Async>
    </>
  )
}
