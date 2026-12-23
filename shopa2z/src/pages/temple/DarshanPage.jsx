import { BedDouble, CalendarX2, CircleCheck, ExternalLink, Landmark, MapPin, Route, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { PageHead } from '@/components/common/PageHero'
import { SceneArt } from '@/components/common/SceneArt'
import { SelectField } from '@/components/forms/Fields'
import { EnquiryModal } from '@/components/forms/EnquiryModal'
import { hotels, packages, temples } from '@/data/places'
import { usePageTitle } from '@/hooks/usePageTitle'
import { askPackage } from '@/components/travel/TravelCards'

const Box = ({ icon: Icon, title, children }) => <section className="card p-5 sm:p-6"><h2 className="mb-3 flex items-center gap-2.5 text-xl"><Icon className="size-6 text-[#d9860a]" />{title}</h2>{children}</section>

export default function DarshanPage() {
  const { id } = useParams()
  const go = useNavigate()
  const [ask, setAsk] = useState(null)
  const t = id ? temples.find((x) => x.id === id) : temples[0]
  usePageTitle(t ? `${t.name}: darshan information` : 'Darshan information')
  if (!t) return <Navigate to="/temples" replace />
  const trip = packages.find((p) => p.name.toLowerCase().includes({ tirumala: 'tirupati', srikalahasti: 'tirupati', kanipakam: 'tirupati', kashi: 'kashi', shirdi: 'shirdi' }[t.id] ?? '!'))
  const stay = hotels.some((h) => h.city === t.city)
  return (
    <div className="wrap py-8">
      <PageHead title="Darshan Information" crumbs={[{ label: 'Temple & Spiritual', to: '/temples' }, { label: 'Darshan information' }]}><SelectField id="temple" aria-label="Choose a temple" className="w-full sm:w-80" options={temples} value={t.id} onChange={(e) => go(`/darshan/${e.target.value}`)} /></PageHead>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-5">
          <article className="card overflow-hidden"><SceneArt sky={t.sky} image="/assets/images/catalog/temple.webp" className="h-60" /><div className="p-5 sm:p-6"><h2 className="text-[26px] leading-tight">{t.name}</h2><p className="mt-1 font-semibold text-[#8a5200]">{t.deity}</p><p className="mt-1 flex items-center gap-1.5 text-sub"><MapPin className="size-4" />{t.city}, {t.state}</p><p className="mt-4 text-base">{t.about}</p></div></article>
          <Box icon={Route} title="How to reach"><p>{t.reach}</p></Box>
          <Box icon={CircleCheck} title="Before you go"><ul className="space-y-2">{[...t.tips, 'Check timings on the official site on the day you travel'].map((x) => <li key={x} className="flex gap-2.5"><CircleCheck className="mt-0.5 size-[18px] shrink-0 text-fresh" />{x}</li>)}</ul></Box>
          <Box icon={BedDouble} title="Stay and travel"><p>Many temples offer rooms through their own office. You can also look at sample stays and packages here.</p><div className="mt-4 flex flex-wrap gap-3"><Button variant="outline" to={stay ? `/travel/hotels?city=${t.city}` : '/travel/hotels'}>See stays</Button>{trip && <Button variant="outline" onClick={() => setAsk(askPackage(trip))}>Ask about {trip.name}</Button>}</div></Box>
        </div>
        <aside className="space-y-5 lg:sticky lg:top-[142px]">
          <section className="hero-bg rounded-2xl p-6 text-white"><ShieldCheck className="size-9 text-gold" /><h2 className="mt-3 text-xl">{t.officialUrl ? 'Book on the official site' : 'Official link not added yet'}</h2><p className="mt-2 text-white/85">{t.officialUrl ? 'Tickets and passes are issued only by:' : 'We have not confirmed the booking address for this temple, so we do not show a link. It is managed by:'}</p><p className="mt-1 font-bold">{t.authority}</p>{t.officialUrl && <><Button href={t.officialUrl} variant="gold" size="lg" full icon={ExternalLink} className="mt-5">Open official site</Button><p className="mt-3 text-sm break-all text-white/75">{new URL(t.officialUrl).host}</p></>}</section>
          <Box icon={CalendarX2} title="Availability"><p>Live darshan slots are not shown here, because no authorised feed is connected. Please check the official site.</p></Box>
          <p className="flex gap-2.5 rounded-2xl bg-[#fdeeee] p-4 text-sm text-[#7d0d15]"><Landmark className="mt-0.5 size-5 shrink-0" />ShopA2Z does not sell or confirm temple tickets. Be careful with anyone who offers them outside the official channel.</p>
        </aside>
      </div>
      <EnquiryModal target={ask} onClose={() => setAsk(null)} dateLabel="Travel date" />
    </div>
  )
}
