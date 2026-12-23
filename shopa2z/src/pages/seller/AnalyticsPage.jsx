import { ClipboardList, IndianRupee, Percent, ShoppingBag } from 'lucide-react'
import { useState } from 'react'
import { BarList, ChartCard, ColumnChart } from '@/components/charts/Charts'
import { DataTable } from '@/components/common/DataTable'
import { Async, StatCard, Status, Tabs } from '@/components/common/ui'
import { DashHead } from '@/components/layout/DashboardLayout'
import { useAuth } from '@/context/AuthContext'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useQuery } from '@/hooks/useQuery'
import { orderService, settlementService } from '@/services'
import { date, inr, inrShort } from '@/utils/format'
import { countBy, revenue, salesByDay, topProducts, within } from '@/utils/stats'

export default function AnalyticsPage() {
  usePageTitle('Sales analytics')
  const { user } = useAuth()
  const [days, setDays] = useState(30)
  const q = useQuery(async () => { const [orders, pay] = await Promise.all([orderService.list({ sellerId: user.id }), settlementService.list({ payeeId: user.id })]); return { orders, pay } }, [user.id], ['orders', 'settlements'])
  return (
    <>
      <DashHead title="Sales analytics"><Tabs label="Period" value={days} onChange={setDays} tabs={[7, 14, 30, 90].map((d) => ({ id: d, label: `${d} days` }))} /></DashHead>
      <Async query={q}>
        {({ orders: all, pay: allPay }) => {
          const orders = within(all, days), pay = within(allPay, days), good = orders.filter((o) => o.status !== 'Cancelled'), chart = salesByDay(all, days)
          return (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard icon={ShoppingBag} label="Sales" value={inrShort(revenue(orders))} /><StatCard icon={ClipboardList} label="Orders" value={orders.length} tone="gold" /><StatCard icon={IndianRupee} label="Average order" value={inrShort(good.length ? revenue(orders) / good.length : 0)} tone="blue" /><StatCard icon={Percent} label="Cancelled" value={`${orders.length ? Math.round(((orders.length - good.length) / orders.length) * 100) : 0}%`} tone="red" /></div>
              <ChartCard title={`Sales, last ${days} days`} data={chart} series={[{ key: 'value', label: 'Sales' }]} format={inrShort}><ColumnChart data={chart} format={inrShort} height={260} label={`Sales over ${days} days`} /></ChartCard>
              <div className="grid items-start gap-5 xl:grid-cols-2"><section className="card p-5"><h2 className="mb-4 text-[17px]">Product performance</h2><BarList data={topProducts(orders)} valueKey="revenue" format={inr} /></section><section className="card p-5"><h2 className="mb-4 text-[17px]">Orders by status</h2><BarList data={Object.entries(countBy(orders, (o) => o.status)).map(([label, value]) => ({ label, value }))} /></section></div>
              <section><h2 className="mb-3 text-xl">Settlements</h2><DataTable rows={pay} empty="No settlements in this period" columns={[{ key: 'orderId', label: 'Order' }, { key: 'date', label: 'Date', render: (p) => date(p.date) }, { key: 'gross', label: 'Sale', align: 'right', render: (p) => inr(p.gross) }, { key: 'fee', label: 'Fee (5%)', align: 'right', render: (p) => `− ${inr(p.fee)}` }, { key: 'amount', label: 'You receive', align: 'right', render: (p) => <b>{inr(p.amount)}</b> }, { key: 'status', label: 'Status', render: (p) => <Status value={p.status} /> }]} /></section>
            </div>
          )
        }}
      </Async>
    </>
  )
}
