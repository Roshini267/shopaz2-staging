import { ArrowRight, ChevronLeft, ChevronRight, CircleAlert, FlaskConical, Minus, PackageOpen, Plus, Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import { inr } from '@/utils/format'
import { Button } from './Button'

export function SectionTitle({ title, sub, icon: Icon, iconClass = 'text-leaf', to, linkLabel, children }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <div className="flex items-stretch gap-3">
        <span className="w-[5px] shrink-0 rounded-sm bg-gold" aria-hidden />
        <div>
          <h2 className="flex items-center gap-2 text-[22px] leading-tight sm:text-[26px]">{title}{Icon && <Icon className={`size-6 ${iconClass}`} />}</h2>
          {sub && <p className="mt-0.5 text-sm text-[#404440] sm:text-[15px]">{sub}</p>}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        {children}
        {to && <Link to={to} className="group inline-flex items-center gap-2 text-[15px] font-bold hover:text-fresh">{linkLabel}<ArrowRight className="size-[18px] transition group-hover:translate-x-1" /></Link>}
      </div>
    </div>
  )
}

const tones = {
  green: 'bg-[#e2f3e7] text-[#0d5a2a]', gold: 'bg-[#fff2cc] text-[#6d4c00]', red: 'bg-[#fde4e4] text-[#97101a]', blue: 'bg-[#e1ecfd] text-[#1a4688]', grey: 'bg-[#eceeeb] text-[#444944]', purple: 'bg-[#ece4fb] text-[#4d2590]',
}
export const Badge = ({ tone = 'grey', children, className = '' }) => <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold whitespace-nowrap ${tones[tone]} ${className}`}>{children}</span>

const statusTone = {
  Placed: 'gold', Packed: 'blue', Shipped: 'blue', 'Out for delivery': 'purple', Delivered: 'green', Cancelled: 'red', Pending: 'gold', Live: 'green', Paused: 'grey', Rejected: 'red', Approved: 'green', Active: 'green', Suspended: 'red', Paid: 'green', Refunded: 'purple',
  Open: 'red', 'In review': 'gold', Resolved: 'green', Requested: 'gold', 'Picked up': 'blue', Successful: 'green', Received: 'gold', Contacted: 'blue', Closed: 'grey',
}
export const Status = ({ value }) => <Badge tone={statusTone[value]}>{value}</Badge>

export const Stars = ({ value, count }) => (
  <span className="inline-flex items-center gap-1.5 text-sm text-[#404440]">
    <Star className="size-4 fill-[#f7b500] text-[#f7b500]" aria-hidden />
    {value ? <span className="num"><span className="sr-only">Rated </span>{value}{count != null && <span className="text-sub"> ({count})</span>}</span> : <span className="text-sub">New</span>}
  </span>
)

export const Price = ({ price, mrp, size = 'md', green }) => (
  <span className="inline-flex flex-wrap items-baseline gap-x-2">
    <span className={`num font-extrabold ${green ? 'text-leaf' : 'text-deal'} ${{ sm: 'text-base', md: 'text-lg', lg: 'text-3xl' }[size]}`}>{inr(price)}</span>
    {mrp > price && <s className={`num text-sub ${size === 'lg' ? 'text-lg' : 'text-[13px]'}`}><span className="sr-only">Was </span>{inr(mrp)}</s>}
  </span>
)

export function Stepper({ value, onChange, min = 1, max = 999, label = 'Quantity' }) {
  const b = 'grid size-9 place-items-center rounded-lg text-brand hover:bg-ivory disabled:opacity-35'
  return (
    <div className="inline-flex items-center rounded-xl border border-[#cbd2ca] bg-white p-0.5" role="group" aria-label={label}>
      <button type="button" className={b} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label="Decrease"><Minus className="size-4" /></button>
      <span className="num min-w-9 text-center font-bold" aria-live="polite">{value}</span>
      <button type="button" className={b} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Increase"><Plus className="size-4" /></button>
    </div>
  )
}

export function Tabs({ tabs, value, onChange, label = 'Filter' }) {
  return (
    <div className="no-bar -mx-1 flex gap-2 overflow-x-auto px-1 py-1" role="group" aria-label={label}>
      {tabs.map((t) => {
        const o = typeof t === 'string' ? { id: t, label: t } : t
        const on = o.id === value
        return <button key={o.id} type="button" aria-pressed={on} onClick={() => onChange(o.id)} className={`min-h-10 shrink-0 rounded-full border px-4 text-sm font-bold transition ${on ? 'border-brand bg-brand text-white' : 'border-line bg-white text-[#404440] hover:border-brand'}`}>{o.label}{o.count != null && <span className={`num ml-1.5 ${on ? 'text-gold' : 'text-sub'}`}>{o.count}</span>}</button>
      })}
    </div>
  )
}

export function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null
  const b = 'grid size-10 place-items-center rounded-xl border border-line bg-white font-bold hover:border-brand disabled:opacity-40'
  return (
    <nav className="mt-8 flex justify-center gap-2" aria-label="Pages">
      <button className={b} disabled={page === 1} onClick={() => onChange(page - 1)} aria-label="Previous page"><ChevronLeft className="size-5" /></button>
      {Array.from({ length: pages }, (_, i) => i + 1).map((p) => <button key={p} onClick={() => onChange(p)} aria-current={p === page ? 'page' : undefined} className={`${b} ${p === page ? '!border-brand !bg-brand text-white' : ''}`}>{p}</button>)}
      <button className={b} disabled={page === pages} onClick={() => onChange(page + 1)} aria-label="Next page"><ChevronRight className="size-5" /></button>
    </nav>
  )
}

export const Breadcrumbs = ({ items }) => (
  <nav aria-label="Breadcrumb" className="no-bar mb-4 flex items-center gap-1.5 overflow-x-auto text-sm whitespace-nowrap text-sub">
    <Link to="/" className="hover:text-brand">Home</Link>
    {items.map((i) => <span key={i.label} className="flex items-center gap-1.5"><ChevronRight className="size-3.5" />{i.to ? <Link to={i.to} className="hover:text-brand">{i.label}</Link> : <span className="font-semibold text-ink" aria-current="page">{i.label}</span>}</span>)}
  </nav>
)

/** Marks anything that is simulated or uses sample data. */
export const DemoNote = ({ children, className = '' }) => (
  <div className={`flex items-start gap-2.5 rounded-xl border border-[#f0dc9b] bg-[#fff9e6] px-4 py-3 text-sm text-[#594000] ${className}`}>
    <FlaskConical className="mt-0.5 size-4 shrink-0" aria-hidden /><div>{children}</div>
  </div>
)
export const ErrorNote = ({ children }) => children ? <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-[#f3bcbc] bg-[#fdeeee] px-4 py-3 text-sm font-medium text-[#8a0f18]"><CircleAlert className="mt-0.5 size-4 shrink-0" />{children}</div> : null

export const EmptyState = ({ icon: Icon = PackageOpen, title, text, action, className = '', heading: H = 'h3' }) => (
  <div className={`card flex flex-col items-center px-6 py-12 text-center ${className}`}>
    <span className="mb-4 grid size-16 place-items-center rounded-full bg-[#e8f5e4] text-fresh"><Icon className="size-8" /></span>
    <H className="text-lg">{title}</H>
    {text && <p className="mt-1.5 max-w-md text-sub">{text}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
)

export const Skeleton = ({ rows = 3 }) => (
  <div role="status" aria-label="Loading" className="space-y-3">{Array.from({ length: rows }, (_, i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-mist" />)}</div>
)

/** Handles loading, error and empty for a useQuery result. */
export function Async({ query, empty, isEmpty = (d) => Array.isArray(d) && !d.length, rows, children }) {
  if (query.error && !query.data) return <EmptyState icon={CircleAlert} title="This did not load" text={query.error.message} action={<Button onClick={query.reload}>Try again</Button>} />
  if (query.data === undefined) return <Skeleton rows={rows} />
  if (empty && isEmpty(query.data)) return empty
  return children(query.data)
}

export function StatCard({ icon: Icon, label, value, note, tone = 'green' }) {
  return (
    <div className="card flex items-start gap-3.5 p-4 sm:p-5">
      <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${tones[tone]}`}><Icon className="size-5" /></span>
      <div className="min-w-0"><p className="text-sm text-sub">{label}</p><p className="truncate text-xl font-extrabold tracking-tight sm:text-2xl">{value}</p>{note && <p className="mt-0.5 text-xs text-sub">{note}</p>}</div>
    </div>
  )
}

export function Timeline({ steps, history, cancelled }) {
  const at = (s) => history.findLast((h) => h.status === s)?.at
  const list = cancelled ? history.map((h) => h.status) : steps
  const last = cancelled ? list.length - 1 : list.reduce((m, s, i) => (at(s) ? i : m), -1)
  return (
    <ol className="space-y-0">
      {list.map((s, i) => {
        const done = i <= last
        const bad = cancelled && i === list.length - 1
        return (
          <li key={s} className="relative flex gap-4 pb-7 last:pb-0" aria-current={i === last ? 'step' : undefined}>
            {i < list.length - 1 && <span className={`absolute top-7 bottom-0 left-[13px] w-0.5 ${i < last ? 'bg-fresh' : 'bg-line'}`} aria-hidden />}
            <span className={`z-[1] grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold ${bad ? 'bg-[#b3161f] text-white' : done ? 'bg-fresh text-white' : 'border-2 border-line bg-white text-sub'} ${i === last && !bad ? 'ring-4 ring-fresh/20' : ''}`}>{i + 1}</span>
            <div className="pt-0.5"><p className={`font-bold ${done ? '' : 'text-sub'}`}>{s}</p><p className="text-sm text-sub">{at(s) ? new Date(at(s)).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : 'Not yet'}</p></div>
          </li>
        )
      })}
    </ol>
  )
}

export const ProgressBar = ({ value, label }) => (
  <div role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} aria-label={label} className="h-2.5 overflow-hidden rounded-full bg-[#dcefe0]"><div className="h-full rounded-full bg-fresh transition-[width] duration-500" style={{ width: `${Math.min(100, value)}%` }} /></div>
)

export const DetailList = ({ items }) => (
  <dl className="divide-y divide-line text-sm">{Object.entries(items).map(([k, v]) => <div key={k} className="flex justify-between gap-6 py-2.5"><dt className="text-sub">{k}</dt><dd className="text-right font-semibold break-words">{v}</dd></div>)}</dl>
)
