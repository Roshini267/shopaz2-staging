import { CircleCheck, Hourglass, IndianRupee } from 'lucide-react'
import { BarList, ChartCard, ColumnChart } from '@/components/charts/Charts'
import { DataTable } from '@/components/common/DataTable'
import { Async, DemoNote, StatCard, Status } from '@/components/common/ui'
import { DashHead } from '@/components/layout/DashboardLayout'
import { useAuth } from '@/context/AuthContext'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useQuery } from '@/hooks/useQuery'
import { orderService, settlementService } from '@/services'
import { date, inr, inrShort } from '@/utils/format'
import { salesByDay, topProducts } from '@/utils/stats'

export default function FarmerEarningsPage() {
  usePageTitle('Earnings')
  const { user } = useAuth()
  const q = useQuery(async () => { const [pay, orders] = await Promise.all([settlementService.list({ payeeId: user.id }), orderService.list({ sellerId: user.id })]); return { pay, orders } }, [user.id], ['settlements', 'orders'])
  return (
    <>
      <DashHead title="Earnings" text="Money is settled after each order is delivered." />
      <Async query={q}>
        {({ pay, orders }) => {
          const sum = (s) => pay.filter((p) => !s || p.status === s).reduce((t, p) => t + p.amount, 0)
          const days = salesByDay(orders, 30)
          return (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-3"><StatCard icon={IndianRupee} label="Total earnings" value={inr(sum())} /><StatCard icon={Hourglass} label="Pending settlements" value={inr(sum('Pending'))} tone="gold" /><StatCard icon={CircleCheck} label="Completed payments" value={inr(sum('Paid'))} tone="blue" /></div>
              <div className="grid items-start gap-5 xl:grid-cols-[1.5fr_1fr]"><ChartCard title="Sales, last 30 days" data={days} series={[{ key: 'value', label: 'Sales' }]} format={inrShort}><ColumnChart data={days} format={inrShort} label="Sales over the last 30 days" /></ChartCard><section className="card p-5"><h2 className="mb-4 text-[17px]">Sales by produce</h2><BarList data={topProducts(orders)} valueKey="revenue" format={inr} /></section></div>
              <section><h2 className="mb-3 text-xl">Transactions</h2><DataTable rows={pay} empty="No settlements yet" columns={[{ key: 'id', label: 'Reference' }, { key: 'orderId', label: 'Order' }, { key: 'date', label: 'Date', render: (p) => date(p.date) }, { key: 'amount', label: 'Amount', align: 'right', render: (p) => <b>{inr(p.amount)}</b> }, { key: 'status', label: 'Status', render: (p) => <Status value={p.status} /> }]} /></section>
              <DemoNote>Demo figures. No bank transfers are made.</DemoNote>
            </div>
          )
        }}
      </Async>
    </>
  )
}
