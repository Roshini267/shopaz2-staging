import { Bus, Hotel, Palmtree, Plane, TrainFront } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHero } from '@/components/common/PageHero'
import { SceneArt } from '@/components/common/SceneArt'
import { DemoNote, SectionTitle } from '@/components/common/ui'
import { EnquiryModal } from '@/components/forms/EnquiryModal'
import { TransportSearch } from '@/components/forms/TransportSearch'
import { HotelCard, PackageCard, askHotel, askPackage } from '@/components/travel/TravelCards'
import { destinations, hotels, packages } from '@/data/places'
import { usePageTitle } from '@/hooks/usePageTitle'
import { inr } from '@/utils/format'

const kinds = [[Bus, 'Buses', '/travel/transport?mode=bus', '#fff0dc'], [TrainFront, 'Trains', '/travel/transport?mode=train', '#e8f5e4'], [Plane, 'Flights', '/travel/transport?mode=flight', '#e1f1ff'], [Hotel, 'Hotels', '/travel/hotels', '#eee8ff'], [Palmtree, 'Packages', '/travel/hotels?view=packages', '#ffe6f0']]

export default function TravelHomePage() {
  usePageTitle('Travel and booking')
  const [ask, setAsk] = useState(null)
  return (
    <>
      <PageHero eyebrow="Travel & Booking" title="Where to" accent="next?" text="Compare ways to get there, find a place to stay and plan the whole trip." side={<TransportSearch />} />
      <div className="wrap space-y-12 py-9">
        <DemoNote>Schedules, stays and fares are samples. You can send an enquiry, but tickets are not sold here yet.</DemoNote>
        <section><SectionTitle title="Ways to Travel" /><ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{kinds.map(([I, l, to, bg]) => <li key={l}><Link to={to} className="flex items-center gap-4 rounded-2xl p-5 text-lg font-bold transition hover:shadow-lift" style={{ background: bg }}><I className="size-8 text-brand" strokeWidth={1.7} />{l}</Link></li>)}</ul></section>
        <section><SectionTitle title="Popular Destinations" /><ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{destinations.map((d) => <li key={d.id}><Link to={`/travel/hotels?city=${d.name}`} className="group relative block overflow-hidden rounded-2xl"><SceneArt sky={d.sky} image={d.image} className="h-56 transition duration-500 group-hover:scale-[1.03]" /><div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-forest/90 to-transparent p-5 pt-14 text-white"><p className="text-sm font-semibold text-gold">{d.tag}</p><h3 className="text-2xl">{d.name}</h3><p className="num flex justify-between text-[15px]"><span>{d.state}</span><span>From {inr(d.from)}</span></p></div></Link></li>)}</ul></section>
        <section><SectionTitle title="Places to Stay" to="/travel/hotels" linkLabel="View All Stays" /><ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{hotels.slice(0, 3).map((h) => <HotelCard key={h.id} h={h} onAsk={() => setAsk(askHotel(h))} />)}</ul></section>
        <section><SectionTitle title="Travel Packages" to="/travel/hotels?view=packages" linkLabel="View All Packages" /><ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{packages.filter((p) => p.kind === 'leisure').map((p) => <PackageCard key={p.id} p={p} onAsk={() => setAsk(askPackage(p))} />)}</ul></section>
      </div>
      <EnquiryModal target={ask} onClose={() => setAsk(null)} dateLabel="Travel date" />
    </>
  )
}
