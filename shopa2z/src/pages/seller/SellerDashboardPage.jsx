import { Boxes, ChartLine, ClipboardList, IndianRupee, PackagePlus, ShoppingBag, Store, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ChartCard, ColumnChart } from '@/components/charts/Charts'
import { Button } from '@/components/common/Button'
import { Async, StatCard } from '@/components/common/ui'
import { QuickActions, RecentOrders } from '@/components/dashboard/RecentOrders'
import { LOW_STOCK } from '@/components/dashboard/StockManager'
import { DashHead } from '@/components/layout/DashboardLayout'
import { useAuth } from '@/context/AuthContext'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useQuery } from '@/hooks/useQuery'
import { orderService, productService, settlementService } from '@/services'
import { inr, inrShort, plural } from '@/utils/format'
import { revenue, salesByDay } from '@/utils/stats'

export default function SellerDashboardPage() {
  usePageTitle('Seller dashboard')
  const { user } = useAuth()
  const q = useQuery(async () => { const [products, orders, pay] = await Promise.all([productService.list({ sellerId: user.id }), orderService.list({ sellerId: user.id }), settlementService.list({ payeeId: user.id })]); return { products, orders: orders.sort((a, b) => new Date(b.date) - new Date(a.date)), pay } }, [user.id], ['products', 'orders', 'settlements'])
  return (
    <>
      <DashHead title={user.business ?? user.name} text="Your shop at a glance."><Button to="/seller/add-product" variant="gold" icon={PackagePlus}>Add product</Button></DashHead>
      <Async query={q} rows={4}>
        {({ products, orders, pay }) => {
          const low = products.filter((p) => p.stock < LOW_STOCK)
          const days = salesByDay(orders, 30)
          return (
            <div className="space-y-5">
              {low.length > 0 && <Link to="/seller/inventory" className="flex items-center gap-3 rounded-2xl border border-[#f0dc9b] bg-[#fff9e6] px-5 py-3.5 font-bold text-[#594000] hover:bg-[#fff2cc]"><TriangleAlert className="size-5" />{plural(low.length, 'product')} low or out of stock</Link>}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard icon={ShoppingBag} label="Total sales" value={inrShort(revenue(orders))} note="All orders except cancelled" /><StatCard icon={ClipboardList} label="Orders" value={orders.length} note={`${orders.filter((o) => o.status === 'Placed').length} waiting`} tone="gold" /><StatCard icon={Store} label="Active products" value={products.filter((p) => p.status === 'Live').length} tone="blue" /><StatCard icon={IndianRupee} label="Revenue after fees" value={inrShort(pay.reduce((s, p) => s + p.amount, 0))} note="Delivered orders" tone="purple" /></div>
              <div className="grid items-start gap-5 xl:grid-cols-[1.5fr_1fr]"><ChartCard title="Sales, last 30 days" data={days} series={[{ key: 'value', label: 'Sales' }]} format={inrShort}><ColumnChart data={days} format={inrShort} label="Sales over the last 30 days" /></ChartCard><QuickActions items={[['Add product', '/seller/add-product', PackagePlus], ['Update stock', '/seller/inventory', Boxes], ['See orders', '/seller/orders', ClipboardList], ['Sales analytics', '/seller/analytics', ChartLine]]} /></div>
              <RecentOrders orders={orders} to="/seller/orders" />
              <p className="text-sm text-sub">Average order value {inr(revenue(orders) / Math.max(1, orders.filter((o) => o.status !== 'Cancelled').length))}</p>
            </div>
          )
        }}
      </Async>
    </>
  )
}
