import { Download } from 'lucide-react'
import { useState } from 'react'
import { BarList, ChartCard, ColumnChart, LineChart } from '@/components/charts/Charts'
import { Button } from '@/components/common/Button'
import { Async, Tabs } from '@/components/common/ui'
import { DashHead } from '@/components/layout/DashboardLayout'
import { categoryName } from '@/data/categories'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useQuery } from '@/hooks/useQuery'
import { orderService, productService, userService } from '@/services'
import { inr, inrShort } from '@/utils/format'
import { countBy, revenue, salesByDay, topProducts, within } from '@/utils/stats'

function download(orders, days) {
  const cell = (v) => `"${String(/^[=+\-@]/.test(v) ? `'${v}` : v).replaceAll('"', '""')}"`
  const rows = [['Order', 'Date', 'Customer', 'Seller', 'Items', 'Total', 'Method', 'Status'], ...orders.map((o) => [o.id, o.date.slice(0, 10), o.customerName, o.sellerName, o.items.map((i) => `${i.name} x${i.qty}`).join('; '), o.total, o.payment.method, o.status])]
  const url = URL.createObjectURL(new Blob(['\ufeff' + rows.map((r) => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }))
  Object.assign(document.createElement('a'), { href: url, download: `shopa2z-orders-${days}-days.csv` }).click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
const months = (users) => Array.from({ length: 12 }, (_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - (10 - i)); d.setHours(0, 0, 0, 0); const before = (r) => users.filter((u) => new Date(u.joined) < d && (r ? u.role === r : ['farmer', 'seller'].includes(u.role))).length; const m = new Date(d); m.setDate(0); return { label: m.toLocaleDateString('en-IN', { month: 'short' }), customers: before('customer'), partners: before() } })

export default function ReportsPage() {
  usePageTitle('Analytics and reports')
  const [days, setDays] = useState(30)
  const q = useQuery(async () => { const [orders, products, users] = await Promise.all([orderService.list({ limit: 100 }), productService.list({ limit: 100 }), userService.list({ limit: 100 })]); return { orders, products, users } }, [], ['orders', 'products', 'users'])
  return (
    <Async query={q} rows={4}>
      {({ orders: all, products, users }) => {
        const orders = within(all, days), chart = salesByDay(all, days), growth = months(users)
        const cat = {}
        orders.filter((o) => o.status !== 'Cancelled').forEach((o) => o.items.forEach((i) => { const c = categoryName(products.find((p) => p.id === i.productId)?.category ?? 'Other'); cat[c] = (cat[c] ?? 0) + i.price * i.qty }))
        const asList = (m) => Object.entries(m).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value)
        const bySeller = {}; orders.filter((o) => o.status !== 'Cancelled').forEach((o) => { bySeller[o.sellerName] = (bySeller[o.sellerName] ?? 0) + o.subtotal })
        return (
          <>
            <DashHead title="Analytics & reports" text={`${orders.length} orders worth ${inr(revenue(orders))} in this period`}><Tabs label="Period" value={days} onChange={setDays} tabs={[7, 30, 90].map((d) => ({ id: d, label: `${d} days` }))} /><Button variant="outline" icon={Download} onClick={() => download(orders, days)}>Download CSV</Button></DashHead>
            <div className="grid items-start gap-5 xl:grid-cols-2">
              <ChartCard title="Sales" sub={`Last ${days} days`} data={chart} series={[{ key: 'value', label: 'Sales' }]} format={inrShort}><ColumnChart data={chart} format={inrShort} label="Sales" /></ChartCard>
              <ChartCard title="Orders" sub={`Last ${days} days`} data={chart} series={[{ key: 'orders', label: 'Orders' }]}><ColumnChart data={chart} valueKey="orders" label="Orders" /></ChartCard>
              <ChartCard title="User growth" sub="Total accounts by month" data={growth} series={[{ key: 'customers', label: 'Customers' }, { key: 'partners', label: 'Farmers and sellers' }]}><LineChart data={growth} series={[{ key: 'customers', label: 'Customers' }, { key: 'partners', label: 'Farmers and sellers' }]} label="User growth" /></ChartCard>
              <section className="card p-5"><h2 className="mb-4 text-[17px]">Sales by category</h2><BarList data={asList(cat)} format={inr} /></section>
              <section className="card p-5"><h2 className="mb-4 text-[17px]">Top products</h2><BarList data={topProducts(orders)} valueKey="revenue" format={inr} /></section>
              <section className="card p-5"><h2 className="mb-4 text-[17px]">Top sellers and farmers</h2><BarList data={asList(bySeller)} format={inr} /></section>
              <section className="card p-5"><h2 className="mb-4 text-[17px]">Orders by status</h2><BarList data={asList(countBy(orders, (o) => o.status))} /></section>
              <section className="card p-5"><h2 className="mb-4 text-[17px]">Payment methods</h2><BarList data={asList(countBy(orders, (o) => o.payment.method))} /></section>
            </div>
          </>
        )
      }}
    </Async>
  )
}
