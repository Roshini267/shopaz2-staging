import { MapPin, Wrench } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { PageHero } from '@/components/common/PageHero'
import { DemoNote, Stars, Tabs } from '@/components/common/ui'
import { EnquiryModal } from '@/components/forms/EnquiryModal'
import { providers } from '@/data/places'
import { usePageTitle } from '@/hooks/usePageTitle'
import { inr } from '@/utils/format'

export default function LocalServicesPage() {
  usePageTitle('Local services')
  const [params, setParams] = useSearchParams()
  const [ask, setAsk] = useState(null)
  const type = providers.some((p) => p.service === params.get('type')) ? params.get('type') : 'All'
  return (
    <>
      <PageHero eyebrow="Local Services" title="Skilled help," accent="close to home." text="Electricians, plumbers, tailors, painters and more. Ask for a visit and agree the price before work starts." />
      <div className="wrap py-8">
        <Tabs label="Service" value={type} onChange={(t) => setParams(t === 'All' ? {} : { type: t }, { preventScrollReset: true })} tabs={['All', ...providers.map((p) => p.service)]} />
        <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {providers.filter((p) => type === 'All' || p.service === type).map((p) => (
            <li key={p.id} className="card flex flex-col p-5 transition hover:shadow-lift">
              <div className="flex items-center gap-4"><span className="grid size-16 shrink-0 place-items-center rounded-2xl" style={{ background: p.tint }}><img src={p.image} alt="" className="size-10 object-contain" /></span><div><p className="text-sm font-bold text-fresh">{p.service}</p><h2 className="text-lg leading-snug">{p.name}</h2></div></div>
              <div className="mt-4 flex items-center justify-between"><Stars value={p.rating} count={`${p.jobs} jobs`} /><span className="num text-sm">From <b className="text-base">{inr(p.from)}</b></span></div>
              <p className="mt-2 flex items-center gap-1.5 text-sm text-sub"><MapPin className="size-4" />{p.area}</p>
              <ul className="mt-3 mb-5 flex flex-wrap gap-1.5">{p.skills.map((s) => <li key={s} className="rounded-full bg-mist px-2.5 py-1 text-xs font-semibold">{s}</li>)}</ul>
              <Button full icon={Wrench} className="mt-auto" onClick={() => setAsk({ kind: 'Local service', title: 'Request a visit', subject: `${p.service}: ${p.name}` })}>Request a visit</Button>
            </li>
          ))}
        </ul>
        <DemoNote className="mt-6">Sample providers. Requests are saved in the demo and shown to the admin, but nobody is contacted.</DemoNote>
      </div>
      <EnquiryModal target={ask} onClose={() => setAsk(null)} />
    </>
  )
}
