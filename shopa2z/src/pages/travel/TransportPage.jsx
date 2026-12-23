import { ArrowRight, Clock3 } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { PageHead } from '@/components/common/PageHero'
import { DemoNote, Tabs } from '@/components/common/ui'
import { EnquiryModal } from '@/components/forms/EnquiryModal'
import { MODES, TransportSearch } from '@/components/forms/TransportSearch'
import { cities, transport } from '@/data/places'
import { usePageTitle } from '@/hooks/usePageTitle'
import { date as fmt, inputDate, inr, plural } from '@/utils/format'

const sorts = { depart: (a, b) => a.depart.localeCompare(b.depart), fare: (a, b) => a.fare - b.fare }
export default function TransportPage() {
  usePageTitle('Bus, train and flight')
  const [params] = useSearchParams()
  const [sort, setSort] = useState('depart')
  const [ask, setAsk] = useState(null)
  const pick = (k, ok, d) => (ok(params.get(k)) ? params.get(k) : d)
  const mode = pick('mode', (v) => MODES[v], 'bus'), from = pick('from', (v) => cities.includes(v), 'Kuppam'), to = pick('to', (v) => cities.includes(v) && v !== from, from === 'Bengaluru' ? 'Chennai' : 'Bengaluru'), day = pick('date', (v) => v >= inputDate(), inputDate(1)), pax = pick('pax', (v) => /^[1-6]$/.test(v), '1')
  const [label, Icon] = MODES[mode]
  return (
    <div className="wrap py-8">
      <PageHead title="Bus, Train and Flight" text="Compare sample options, then send an enquiry." crumbs={[{ label: 'Travel & Booking', to: '/travel' }, { label: 'Transport' }]} />
      <TransportSearch key={params.toString()} wide initial={{ mode, from, to, date: day, pax }} />
      <div className="mt-8 mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 className="flex flex-wrap items-center gap-2 text-2xl">{from}<ArrowRight className="size-5 text-fresh" />{to}</h2><p className="text-sub">{fmt(day)}, {plural(+pax, 'passenger')}</p></div><Tabs label="Sort" value={sort} onChange={setSort} tabs={[{ id: 'depart', label: 'Earliest first' }, { id: 'fare', label: 'Lowest fare' }]} /></div>
      <DemoNote className="mb-4">Sample {label.toLowerCase()} schedules. Times, fares and seats are not real.</DemoNote>
      <ul className="space-y-3">{[...transport[mode]].sort(sorts[sort]).map((t) => <li key={t.id} className="card grid items-center gap-4 p-5 sm:grid-cols-[1.4fr_1.6fr_auto]"><div className="flex items-center gap-3"><span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#e2f3e7] text-fresh"><Icon className="size-6" /></span><b>{t.name}</b></div><div className="num flex items-center gap-4"><b className="text-xl">{t.depart}</b><span className="flex flex-1 items-center gap-2 text-sm text-sub"><span className="h-px flex-1 bg-line" /><Clock3 className="size-4" />{t.duration}<span className="h-px flex-1 bg-line" /></span><b className="text-xl">{t.arrive}</b></div><div className="flex items-center justify-between gap-5 sm:justify-end"><p className="num text-right"><b className="text-xl">{inr(t.fare * pax)}</b><span className="block text-xs text-sub">{plural(+pax, 'passenger')}</span></p><Button onClick={() => setAsk({ kind: `${label} travel`, title: `Enquire about this ${label.toLowerCase()}`, subject: `${t.name}, ${from} to ${to}, ${t.depart}, ${plural(+pax, 'passenger')}`, date: day })}>Enquire</Button></div></li>)}</ul>
      {mode === 'train' && <p className="mt-5 text-sm text-sub">Railway tickets are sold by IRCTC and its authorised agents. <a href="https://www.irctc.co.in" target="_blank" rel="noopener noreferrer" className="font-bold text-fresh underline">Open irctc.co.in</a></p>}
      <EnquiryModal target={ask} onClose={() => setAsk(null)} dateLabel="Travel date" />
    </div>
  )
}
