import { Hotel } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { PageHead } from '@/components/common/PageHero'
import { DemoNote, EmptyState, Tabs } from '@/components/common/ui'
import { EnquiryModal } from '@/components/forms/EnquiryModal'
import { SelectField, TextField } from '@/components/forms/Fields'
import { HotelCard, PackageCard, askHotel, askPackage } from '@/components/travel/TravelCards'
import { hotels, packages } from '@/data/places'
import { usePageTitle } from '@/hooks/usePageTitle'
import { inputDate } from '@/utils/format'

export default function HotelsPage() {
  usePageTitle('Hotels and packages')
  const [params, setParams] = useSearchParams()
  const [day, setDay] = useState(inputDate(7))
  const [ask, setAsk] = useState(null)
  const set = (c) => { const n = new URLSearchParams(params); Object.entries(c).forEach(([k, v]) => (v ? n.set(k, v) : n.delete(k))); setParams(n, { replace: true, preventScrollReset: true }) }
  const view = params.get('view') === 'packages' ? 'packages' : 'hotels'
  const city = params.get('city') ?? '', budget = params.get('budget') ?? '', kind = params.get('kind') ?? ''
  const stays = hotels.filter((h) => (!city || h.city === city) && (!budget || h.price <= +budget))
  const trips = packages.filter((p) => !kind || p.kind === kind)
  return (
    <div className="wrap py-8">
      <PageHead title="Hotels & Packages" text="Find a stay or a full trip and send an enquiry." crumbs={[{ label: 'Travel & Booking', to: '/travel' }, { label: 'Hotels & Packages' }]}><Tabs label="View" value={view} onChange={(v) => set({ view: v === 'hotels' ? '' : v })} tabs={[{ id: 'hotels', label: 'Hotels and stays' }, { id: 'packages', label: 'Packages' }]} /></PageHead>
      {view === 'hotels' ? (
        <>
          <div className="card mb-6 grid gap-4 p-5 sm:grid-cols-3"><SelectField id="city" label="City" placeholder="All cities" options={[...new Set(hotels.map((h) => h.city))]} value={city} onChange={(e) => set({ city: e.target.value })} /><TextField id="in" label="Check-in" type="date" min={inputDate()} value={day} onChange={(e) => setDay(e.target.value)} /><SelectField id="budget" label="Budget per night" placeholder="Any budget" options={[{ id: '1500', name: 'Up to ₹1,500' }, { id: '2500', name: 'Up to ₹2,500' }, { id: '4000', name: 'Up to ₹4,000' }]} value={budget} onChange={(e) => set({ budget: e.target.value })} /></div>
          {stays.length ? <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{stays.map((h) => <HotelCard key={h.id} h={h} onAsk={() => setAsk(askHotel(h, day))} />)}</ul> : <EmptyState icon={Hotel} title="No sample stays here yet" text="Try another city or a higher budget." action={<Button onClick={() => set({ city: '', budget: '' })}>Show all stays</Button>} />}
        </>
      ) : <><div className="mb-5"><Tabs label="Kind of trip" value={kind} onChange={(k) => set({ kind: k })} tabs={[{ id: '', label: 'All' }, { id: 'pilgrimage', label: 'Pilgrimage' }, { id: 'leisure', label: 'Holiday' }]} /></div><ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{trips.map((p) => <PackageCard key={p.id} p={p} onAsk={() => setAsk(askPackage(p))} />)}</ul></>}
      <DemoNote className="mt-6">Sample stays and prices. An enquiry is not a booking.</DemoNote>
      <EnquiryModal target={ask} onClose={() => setAsk(null)} dateLabel={view === 'hotels' ? 'Check-in date' : 'Travel date'} />
    </div>
  )
}
