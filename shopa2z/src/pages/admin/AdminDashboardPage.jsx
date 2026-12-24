import { ClipboardList, IndianRupee, MessageSquareWarning, Package, ShieldCheck, Sprout, Store, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { BarList, ChartCard, ColumnChart } from '@/components/charts/Charts'
import { Async, StatCard } from '@/components/common/ui'
import { RecentOrders } from '@/components/dashboard/RecentOrders'
import { DashHead } from '@/components/layout/DashboardLayout'
import { useAuth } from '@/context/AuthContext'
import { categoryName } from '@/data/categories'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useQuery } from '@/hooks/useQuery'
import { complaintService, orderService, partnerService, productService, userService } from '@/services'
import { dateTime, inrShort } from '@/utils/format'
import { ROLES } from '@/utils/roles'
import { countBy, revenue, salesByDay } from '@/utils/stats'

export default function AdminDashboardPage() {
  usePageTitle('Admin dashboard')
  const { user } = useAuth()
  const q = useQuery(async () => {
    const [users, orders, products, apps, complaints] = await Promise.all([userService.list({ limit: 100 }), orderService.list({ limit: 100 }), productService.list({ limit: 100 }), partnerService.list(), complaintService.list({ scope: 'all' })])
    return { users, orders: orders.sort((a, b) => new Date(b.date) - new Date(a.date)), products, apps, complaints }
  }, [], ['users', 'orders', 'products', 'applications', 'complaints'])
  return (
    <>
      <DashHead title="Platform overview" text={`Logged in as ${ROLES[user.role].label}`} />
      <Async query={q} rows={4}>
        {({ users, orders, products, apps, complaints }) => {
          const role = (r) => users.filter((u) => u.role === r).length
          const todo = [['Applications to review', apps.filter((a) => a.status === 'Pending').length, '/admin/verification', ShieldCheck], ['Products to approve', products.filter((p) => p.status === 'Pending').length, '/admin/products', Package], ['Open complaints', complaints.filter((c) => !['Resolved', 'Closed'].includes(c.status)).length, '/admin/complaints', MessageSquareWarning]]
          const days = salesByDay(orders, 30)
          const cats = Object.entries(countBy(products.filter((p) => p.status === 'Live'), (p) => categoryName(p.category))).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value).slice(0, 7)
          const feed = [...orders.map((o) => {
            const last = o.history?.at(-1)
            return { at: last?.at ?? o.date, text: `Order ${o.orderNumber ?? o.id} ${(last?.status ?? o.status ?? 'updated').toLowerCase()}` }
          }), ...apps.map((a) => ({ at: a.date, text: `${a.name} applied as a ${a.type}` })), ...complaints.map((c) => ({ at: c.date, text: `Complaint: ${c.subject}` }))].sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 7)
          return (
            <div className="space-y-5">
              <div className="grid gap-3 md:grid-cols-3">{todo.map(([l, n, to, I]) => <Link key={l} to={to} className={`flex items-center gap-3 rounded-2xl px-5 py-4 font-bold ${n ? 'bg-gold hover:bg-[#ffd55e]' : 'border border-line bg-white text-sub'}`}><I className="size-6" /><span className="flex-1">{l}</span><span className="num text-2xl">{n}</span></Link>)}</div>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"><StatCard icon={Users} label="Customers" value={role('customer')} /><StatCard icon={Store} label="Sellers" value={role('seller')} tone="blue" /><StatCard icon={Sprout} label="Farmers" value={role('farmer')} /><StatCard icon={ClipboardList} label="Orders" value={orders.length} tone="gold" /><StatCard icon={IndianRupee} label="Sales value" value={inrShort(revenue(orders))} tone="purple" note="Excludes cancelled orders" /><StatCard icon={Package} label="Live listings" value={products.filter((p) => p.status === 'Live').length} tone="blue" /></div>
              <div className="grid items-start gap-5 xl:grid-cols-[1.5fr_1fr]"><ChartCard title="Sales, last 30 days" data={days} series={[{ key: 'value', label: 'Sales' }]} format={inrShort}><ColumnChart data={days} format={inrShort} height={250} label="Platform sales over 30 days" /></ChartCard><section className="card p-5"><h2 className="mb-4 text-[17px]">Listings by category</h2><BarList data={cats} /></section><RecentOrders orders={orders} to="/admin/orders" /><section className="card p-5"><h2 className="mb-3 text-[17px]">Platform activity</h2><ul className="space-y-3">{feed.map((f, i) => <li key={i} className="flex gap-3 text-sm"><span className="mt-1.5 size-2 shrink-0 rounded-full bg-fresh" /><span className="min-w-0 flex-1 break-words">{f.text}<span className="block text-sub">{dateTime(f.at)}</span></span></li>)}</ul></section></div>
            </div>
          )
        }}
      </Async>
    </>
  )
}
