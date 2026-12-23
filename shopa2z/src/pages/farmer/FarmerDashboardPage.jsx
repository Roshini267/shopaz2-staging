import { BadgeIndianRupee, ChartLine, ClipboardList, IndianRupee, PackagePlus, Sprout, Store } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ChartCard, ColumnChart } from '@/components/charts/Charts'
import { Button } from '@/components/common/Button'
import { Async, StatCard } from '@/components/common/ui'
import { QuickActions, RecentOrders } from '@/components/dashboard/RecentOrders'
import { DashHead } from '@/components/layout/DashboardLayout'
import { useAuth } from '@/context/AuthContext'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useQuery } from '@/hooks/useQuery'
import { marketService, orderService, productService, settlementService } from '@/services'
import { inr, inrShort } from '@/utils/format'
import { salesByDay } from '@/utils/stats'

export default function FarmerDashboardPage() {
  usePageTitle('Farmer dashboard')
  const { user } = useAuth()
  const q = useQuery(async () => {
    const [listings, orders, pay, market] = await Promise.all([productService.list({ sellerId: user.id }), orderService.list({ sellerId: user.id }), settlementService.list({ payeeId: user.id }), marketService.overview('Kuppam')])
    return { listings, orders: orders.sort((a, b) => new Date(b.date) - new Date(a.date)), pay, market }
  }, [user.id], ['products', 'orders', 'settlements'])
  return (
    <>
      <DashHead title={`Namaste, ${user.name.split(' ')[0]}`} text="Here is how your farm is doing."><Button to="/farmer/add-produce" variant="gold" icon={PackagePlus}>Add produce</Button></DashHead>
      <Async query={q} rows={4}>
        {({ listings, orders, pay, market }) => {
          const waiting = orders.filter((o) => o.status === 'Placed').length
          const days = salesByDay(orders, 30)
          return (
            <div className="space-y-5">
              {waiting > 0 && <Link to="/farmer/orders" className="flex items-center gap-3 rounded-2xl bg-gold px-5 py-4 text-lg font-bold hover:bg-[#ffd55e]"><ClipboardList className="size-6" />{waiting} new {waiting === 1 ? 'order is' : 'orders are'} waiting for you</Link>}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard icon={Sprout} label="Total listings" value={listings.length} /><StatCard icon={Store} label="Active listings" value={listings.filter((l) => l.status === 'Live' && l.stock > 0).length} tone="blue" /><StatCard icon={ClipboardList} label="Total orders" value={orders.length} tone="gold" /><StatCard icon={IndianRupee} label="Total earnings" value={inr(pay.reduce((s, p) => s + p.amount, 0))} tone="purple" /></div>
              <div className="grid items-start gap-5 xl:grid-cols-[1.5fr_1fr]">
                <ChartCard title="Sales, last 30 days" data={days} series={[{ key: 'value', label: 'Sales' }]} format={inrShort}><ColumnChart data={days} format={inrShort} label="Sales over the last 30 days" /></ChartCard>
                <QuickActions items={[['Add produce', '/farmer/add-produce', PackagePlus], ['See orders', '/farmer/orders', ClipboardList], ['Market prices', '/market-prices', ChartLine], ['My earnings', '/farmer/earnings', BadgeIndianRupee]]} />
                <RecentOrders orders={orders} to="/farmer/orders" />
                <section className="card p-5"><div className="mb-2 flex items-center justify-between"><h2 className="text-[17px]">Market price updates</h2><Link to="/market-prices" className="text-sm font-bold text-fresh hover:underline">View all</Link></div><ul className="divide-y divide-line">{market.slice(0, 5).map((m) => <li key={m.commodityId} className="flex items-center gap-3 py-2.5"><img src={m.image} alt="" className="size-9 object-contain" /><span className="flex-1 font-semibold">{m.name}</span><b className="num">{inr(m.modal)}/kg</b><span className={`num w-16 text-right text-sm font-bold ${m.change >= 0 ? 'text-leaf' : 'text-deal'}`}>{m.change >= 0 ? '▲' : '▼'} {Math.abs(m.change)}%</span></li>)}</ul><p className="mt-2 text-xs text-sub">Sample prices, Kuppam market, change over 7 days</p></section>
              </div>
            </div>
          )
        }}
      </Async>
    </>
  )
}
