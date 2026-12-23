import { CalendarDays, Leaf, MapPin, PackageX, Scale, ShoppingCart, Truck, Users, Zap } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { Badge, Breadcrumbs, DetailList, EmptyState, SectionTitle, Skeleton, Stars } from '@/components/common/ui'
import { EnquiryModal } from '@/components/forms/EnquiryModal'
import { Gallery, Reviews } from '@/components/products/DetailParts'
import { ProduceCard, WishButton } from '@/components/products/ProductCard'
import { useShop } from '@/context/ShopContext'
import { usePageTitle } from '@/hooks/usePageTitle'
import { date, inr } from '@/utils/format'

export default function ProduceDetailPage() {
  const { id } = useParams()
  const { products, loading, add } = useShop()
  const [qty, setQty] = useState('1')
  const [bulk, setBulk] = useState(null)
  const go = useNavigate()
  const p = products.find((x) => x.id === id)
  usePageTitle(p?.name)
  if (loading) return <div className="wrap py-10"><Skeleton rows={4} /></div>
  if (!p) return <div className="wrap py-14"><EmptyState heading="h1" icon={PackageX} title="This produce is not available" text="The harvest may be sold out." action={<Button to="/shop?category=fresh">See fresh produce</Button>} /></div>
  if (p.kind !== 'produce') return <Navigate to={`/product/${p.id}`} replace />
  const n = Math.min(Math.max(1, Math.floor(+qty) || 1), p.stock)
  const others = products.filter((x) => x.kind === 'produce' && x.status === 'Live' && x.id !== p.id).sort((a) => (a.sellerId === p.sellerId ? -1 : 1)).slice(0, 6)
  const buyable = p.stock > 0 && p.status === 'Live'
  return (
    <div className="wrap py-8">
      <Breadcrumbs items={[{ label: 'Farmer Marketplace', to: '/farmers' }, { label: p.name }]} />
      <div className="grid gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-12">
        <Gallery key={p.id} product={p} />
        <div>
          <div className="flex flex-wrap gap-2"><Badge tone="green"><Leaf className="size-3.5" />Direct from farmer</Badge><Badge tone="gold">Grade {p.grade}</Badge>{p.status !== 'Live' && <Badge tone="grey">{p.status}</Badge>}</div>
          <div className="mt-2 flex items-start justify-between gap-4"><h1 className="text-[32px] leading-tight sm:text-[38px]">{p.name}</h1><WishButton product={p} className="shrink-0 border border-line" /></div>
          <Stars value={p.rating} count={p.reviews || null} />
          <p className="num mt-4 text-[36px] leading-none font-extrabold text-leaf">{inr(p.price)} <span className="text-lg text-ink">/ {p.unit}</span></p>
          <p className="mt-4 text-[#333733]">{p.description}</p>
          <ul className="mt-5 grid grid-cols-2 gap-3">{[[Scale, 'Available', p.stock ? `${p.stock} ${p.unit}` : 'Sold out'], [Leaf, 'Variety', p.variety], [MapPin, 'Grown at', p.location], [CalendarDays, 'Harvested', p.harvestedAt ? date(p.harvestedAt) : 'Ask the farmer']].map(([I, l, v]) => <li key={l} className="flex items-start gap-3 rounded-xl bg-ivory p-3.5"><I className="mt-0.5 size-5 shrink-0 text-fresh" /><span className="min-w-0"><span className="block text-sm text-sub">{l}</span><b className="break-words">{v}</b></span></li>)}</ul>
          {buyable ? (
            <div className="mt-6"><div className="flex flex-wrap items-end gap-3"><label className="w-32"><span className="mb-1.5 block text-sm font-bold">Quantity ({p.unit})</span><input type="number" min="1" max={p.stock} value={qty} onChange={(e) => setQty(e.target.value)} onBlur={() => setQty(String(n))} className="field num !text-lg font-bold" /></label><div className="flex flex-wrap gap-2">{[1, 5, 10, 25].filter((x) => x <= p.stock).map((x) => <button key={x} onClick={() => setQty(String(x))} className="num min-h-11 rounded-xl border border-line px-3.5 font-bold hover:border-brand">{x}</button>)}</div></div>
              <p className="num mt-3 text-lg">Total <b>{inr(n * p.price)}</b></p>
              <div className="mt-3 flex flex-wrap gap-3"><Button size="lg" variant="green" icon={ShoppingCart} className="flex-1" onClick={() => add(p, n)}>Add to Cart</Button><Button size="lg" variant="gold" icon={Zap} className="flex-1" onClick={() => go(`/checkout?buy=${p.id}&qty=${n}`)}>Buy Now</Button></div></div>
          ) : <p className="mt-6 rounded-xl bg-mist p-4 text-center font-bold text-sub">Sold out for now</p>}
          <div className="mt-3 flex flex-wrap gap-2"><Button variant="outline" icon={Users} onClick={() => setBulk({ kind: 'Bulk order', title: 'Ask for a bulk price', subject: `${p.name} from ${p.sellerName}, ${p.location}` })}>Ask for a bulk price</Button><Button variant="ghost" to="/community">Group buying</Button></div>
          <div className="card mt-6 flex items-center gap-4 p-5"><span className="grid size-14 shrink-0 place-items-center rounded-full bg-[#e2f3e7] text-xl font-extrabold text-leaf">{p.sellerName.split(' ').map((w) => w[0]).join('').slice(0, 2)}</span><div className="min-w-0 flex-1"><p className="text-sm text-sub">Grown and sold by</p><p className="text-lg font-bold">{p.sellerName}</p><p className="flex items-center gap-1.5 text-sm text-sub"><Truck className="size-4" />Packed on the morning of dispatch</p></div><Link to={`/shop?seller=${p.sellerId}`} className="text-sm font-bold text-fresh hover:underline">See all produce</Link></div>
        </div>
      </div>
      <div className="mt-12 space-y-10"><section className="max-w-3xl"><h2 className="mb-3 text-2xl">Quality details</h2><div className="card px-5 py-2"><DetailList items={{ ...p.specs, 'Quality promise': p.warranty }} /></div></section><Reviews key={p.id} product={p} /><section><SectionTitle title="More Fresh Produce" to="/shop?category=fresh" linkLabel="View All" /><div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-6">{others.map((x) => <ProduceCard key={x.id} product={x} />)}</div></section></div>
      <EnquiryModal target={bulk} onClose={() => setBulk(null)} dateLabel="When do you need it?" />
    </div>
  )
}
