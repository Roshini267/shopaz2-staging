import { Clock3, MapPin, Phone, Search, Store, TicketPercent } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/common/Button'
import { Modal } from '@/components/common/Modal'
import { PageHero } from '@/components/common/PageHero'
import { DemoNote, DetailList, EmptyState, Stars, Tabs } from '@/components/common/ui'
import { useShop } from '@/context/ShopContext'
import { stores } from '@/data/places'
import { usePageTitle } from '@/hooks/usePageTitle'

export default function LocalStoresPage() {
  usePageTitle('Local stores')
  const { place } = useShop()
  const [type, setType] = useState('All')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(null)
  const list = stores.filter((s) => (type === 'All' || s.type === type) && `${s.name} ${s.type} ${s.area}`.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => a.distance - b.distance)
  return (
    <>
      <PageHero eyebrow="Local Stores" title="Shops around you," accent="ready to serve." text="Kiranas, bakeries, pharmacies, stationers and more near your home." art="/assets/images/home/promo-stores.webp"><Button to="/seller/register" variant="gold" icon={Store}>List your shop</Button></PageHero>
      <div className="wrap py-8">
        <div className="mb-5 flex flex-wrap items-center gap-4"><label className="relative w-full max-w-sm"><span className="sr-only">Search stores</span><Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-sub" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a shop or area" className="field !pl-10" /></label><p className="flex items-center gap-1.5 text-sub"><MapPin className="size-4 text-fresh" />Sample shops around Kuppam{place.city.startsWith('Kuppam') ? '' : `. ${place.city} is coming later.`}</p></div>
        <Tabs label="Type of shop" value={type} onChange={setType} tabs={['All', ...new Set(stores.map((s) => s.type))]} />
        <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {list.map((s) => (
            <li key={s.id} className="card flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lift">
              <div className="grid h-36 place-items-center" style={{ background: s.tint }}><img src={s.image} alt="" className="h-24 object-contain" /></div>
              <div className="flex flex-1 flex-col p-4"><div className="flex items-start justify-between gap-2"><h2 className="text-lg leading-snug">{s.name}</h2><Stars value={s.rating} /></div><p className="text-sm text-sub">{s.type}, {s.distance} km away</p><p className="mt-2 flex items-center gap-2 text-sm"><Clock3 className="size-4 text-fresh" />{s.open}</p><p className="mt-1 mb-4 flex items-center gap-2 text-sm font-semibold text-[#6d4c00]"><TicketPercent className="size-4" />{s.offers}</p><div className="mt-auto flex gap-2">{(s.sellerId || s.category) && <Button size="sm" className="flex-1" to={s.sellerId ? `/shop?seller=${s.sellerId}` : `/shop?category=${s.category}`}>{s.sellerId ? 'Shop now' : 'Browse items'}</Button>}<Button size="sm" variant="outline" className="flex-1" onClick={() => setOpen(s)}>Details</Button></div></div>
            </li>
          ))}
        </ul>
        {!list.length && <EmptyState icon={Store} title="No shops found" text="Try another type or a shorter word." />}
        <DemoNote className="mt-6">Sample shops. Real shops and live distances appear once a maps service is connected.</DemoNote>
      </div>
      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.name ?? ''}>{open && <><DetailList items={{ Type: open.type, Address: open.area, 'Open hours': open.open, Distance: `${open.distance} km`, Offer: open.offers, Phone: `${open.phone} (sample)` }} /><p className="mt-4 flex items-center gap-2 text-sm text-sub"><Phone className="size-4" />Sample numbers are not in service.</p></>}</Modal>
    </>
  )
}
