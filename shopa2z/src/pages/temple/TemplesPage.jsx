import { ArrowRight, CalendarDays, Landmark, MapPin, Search } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { PageHero } from '@/components/common/PageHero'
import { SceneArt } from '@/components/common/SceneArt'
import { DemoNote, EmptyState, SectionTitle } from '@/components/common/ui'
import { EnquiryModal } from '@/components/forms/EnquiryModal'
import { SelectField } from '@/components/forms/Fields'
import { ProductCard } from '@/components/products/ProductCard'
import { HotelCard, PackageCard, askHotel, askPackage } from '@/components/travel/TravelCards'
import { useShop } from '@/context/ShopContext'
import { hotels, packages, temples } from '@/data/places'
import { usePageTitle } from '@/hooks/usePageTitle'

export default function TemplesPage() {
  usePageTitle('Temples')
  const { products } = useShop()
  const [q, setQ] = useState('')
  const [state, setState] = useState('')
  const [ask, setAsk] = useState(null)
  const list = temples.filter((t) => (!state || t.state === state) && `${t.name} ${t.deity} ${t.city} ${t.state}`.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <>
      <PageHero eyebrow="Temple & Spiritual" title="A calm start to" accent="your yatra." text="Learn about the temple, find its official booking site and plan the journey." art="/assets/images/home/promo-temple.webp"><Button to="/darshan" variant="gold" icon={CalendarDays}>Darshan information</Button></PageHero>
      <div className="wrap space-y-12 py-9">
        <section>
          <SectionTitle title="Discover Temples" icon={Landmark} iconClass="text-[#d9860a]" />
          <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_240px]"><label className="relative"><span className="sr-only">Search temples</span><Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-sub" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a temple, deity or city" className="field !pl-10" /></label><SelectField id="state" aria-label="State" placeholder="All states" options={[...new Set(temples.map((t) => t.state))].sort()} value={state} onChange={(e) => setState(e.target.value)} /></div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{list.map((t) => <li key={t.id} className="card group relative overflow-hidden transition hover:shadow-lift"><SceneArt sky={t.sky} image="/assets/images/catalog/temple.webp" className="h-36" /><div className="p-4"><h3 className="text-[17px] leading-snug"><Link to={`/darshan/${t.id}`} className="after:absolute after:inset-0">{t.name}</Link></h3><p className="mt-1 text-sm font-semibold text-[#8a5200]">{t.deity}</p><p className="mt-1 flex items-center gap-1.5 text-sm text-sub"><MapPin className="size-4" />{t.city}, {t.state}</p><p className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-fresh">View information<ArrowRight className="size-4 transition group-hover:translate-x-1" /></p></div></li>)}</ul>
          {!list.length && <EmptyState icon={Landmark} title="No temples found" text="Try a city or a shorter word." />}
          <p className="mt-3 text-sm text-sub">Pictures are illustrations, not the temples themselves.</p>
        </section>
        <section><SectionTitle title="Pilgrimage Packages" to="/travel/hotels?view=packages&kind=pilgrimage" linkLabel="View All" /><ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{packages.filter((p) => p.kind === 'pilgrimage').map((p) => <PackageCard key={p.id} p={p} onAsk={() => setAsk(askPackage(p))} />)}</ul></section>
        <section><SectionTitle title="Stay Near the Temple" to="/travel/hotels" linkLabel="View All Stays" /><ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{hotels.filter((h) => ['Tirupati', 'Varanasi'].includes(h.city)).map((h) => <HotelCard key={h.id} h={h} onAsk={() => setAsk(askHotel(h))} />)}</ul></section>
        <section><SectionTitle title="Pooja Essentials" to="/shop?category=spiritual" linkLabel="View All" /><div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">{products.filter((p) => p.category === 'spiritual' && p.status === 'Live').slice(0, 4).map((p) => <ProductCard key={p.id} product={p} />)}</div></section>
        <DemoNote>ShopA2Z is not a temple authority and does not sell darshan tickets. Packages and stays are samples.</DemoNote>
      </div>
      <EnquiryModal target={ask} onClose={() => setAsk(null)} dateLabel="Travel date" />
    </>
  )
}
