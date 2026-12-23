import { Link } from 'react-router-dom'
import { Status } from '@/components/common/ui'
import { date, inr } from '@/utils/format'

export function RecentOrders({ orders, to }) {
  return (
    <section className="card p-5"><div className="mb-2 flex items-center justify-between"><h2 className="text-[17px]">Recent orders</h2><Link to={to} className="text-sm font-bold text-fresh hover:underline">View all</Link></div>
      {orders.length ? <ul className="divide-y divide-line">{orders.slice(0, 5).map((o) => <li key={o.id} className="flex items-center gap-3 py-3"><img src={o.items[0].image} alt="" className="size-11 rounded-lg border border-line object-contain p-0.5" /><span className="min-w-0 flex-1"><b className="block truncate">{o.items.map((i) => i.name).join(', ')}</b><span className="text-sm text-sub">{o.customerName}, {date(o.date)}</span></span><span className="text-right"><b className="num block">{inr(o.subtotal)}</b><Status value={o.status} /></span></li>)}</ul> : <p className="py-6 text-center text-sub">No orders yet</p>}
    </section>
  )
}
export const QuickActions = ({ items }) => <section className="card p-5"><h2 className="mb-3 text-[17px]">Quick actions</h2><div className="grid grid-cols-2 gap-3">{items.map(([label, to, Icon]) => <Link key={label} to={to} className="flex min-h-24 flex-col items-center justify-center gap-2 rounded-xl bg-ivory p-3 text-center text-sm font-bold hover:bg-[#e2f3e7]"><Icon className="size-7 text-fresh" />{label}</Link>)}</div></section>
