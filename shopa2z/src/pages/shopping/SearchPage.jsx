import { Clock, Search, Store, TrendingUp } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { PageHead } from '@/components/common/PageHero'
import { EmptyState } from '@/components/common/ui'
import { ProductBrowser } from '@/components/products/ProductBrowser'
import { useShop } from '@/context/ShopContext'
import { categories } from '@/data/categories'
import { providers, stores, temples } from '@/data/places'
import { usePageTitle } from '@/hooks/usePageTitle'
import { searchText } from '@/services'

const popular = ['Tomatoes', 'Headphones', 'Saree', 'Air Fryer', 'Mangoes', 'Smartphone', 'Cricket Bat', 'Electrician']
const Chips = ({ icon: Icon, title, items, onClear }) => items.length > 0 && <section><div className="mb-2.5 flex items-center gap-2"><Icon className="size-[18px] text-fresh" /><h2 className="text-lg">{title}</h2>{onClear && <button onClick={onClear} className="ml-2 text-sm font-bold text-sub underline">Clear</button>}</div><div className="flex flex-wrap gap-2">{items.map((s) => <Link key={s} to={`/search?q=${encodeURIComponent(s)}`} className="inline-flex min-h-10 items-center rounded-full border border-line px-4 font-semibold hover:border-brand hover:bg-ivory">{s}</Link>)}</div></section>

export default function SearchPage() {
  const [params] = useSearchParams()
  const q = (params.get('q') ?? '').trim()
  const { products, error, reload, recent, clearRecent } = useShop()
  usePageTitle(q ? `Results for "${q}"` : 'Search')
  const words = q.toLowerCase().split(/\s+/).filter(Boolean).map((w) => (w.length > 3 ? w.replace(/(es|s)$/, '') : w))
  const hit = (text) => words.every((w) => text.toLowerCase().includes(w))
  const live = products.filter((p) => p.status === 'Live')
  const found = q ? live.filter((p) => hit(searchText(p))) : []
  const cats = q ? categories.filter((c) => hit(`${c.name} ${c.blurb}`)) : []
  const sellers = q ? [...new Map(live.filter((p) => hit(p.sellerName)).map((p) => [p.sellerId, { name: p.sellerName, note: p.kind === 'produce' ? 'Farmer' : 'Seller', to: `/shop?seller=${p.sellerId}` }])).values()] : []
  const places = q ? [
    ...stores.filter((s) => !s.sellerId && hit(`${s.name} ${s.type}`)).map((s) => ({ name: s.name, note: s.type, to: '/local-stores' })),
    ...providers.filter((s) => hit(`${s.name} ${s.service} ${s.skills.join(' ')}`)).map((s) => ({ name: s.name, note: s.service, to: `/local-services?type=${encodeURIComponent(s.service)}` })),
    ...temples.filter((t) => hit(`${t.name} ${t.city} temple darshan`)).map((t) => ({ name: t.name, note: t.city, to: `/darshan/${t.id}` })),
  ] : []
  const others = [...sellers, ...places]
  if (!q) return <div className="wrap py-8"><PageHead title="Search ShopEZ" text="Type a product, farmer, shop or service in the search bar above." /><div className="space-y-8"><Chips icon={Clock} title="Recent searches" items={recent} onClear={clearRecent} /><Chips icon={TrendingUp} title="Popular searches" items={popular} /></div></div>
  const none = !found.length && !cats.length && !others.length
  return (
    <div className="wrap py-8">
      <PageHead title={`Results for “${q}”`} crumbs={[{ label: 'Search' }]} />
      {cats.length > 0 && <section className="mb-7"><h2 className="mb-3 text-lg">Categories</h2><div className="flex flex-wrap gap-3">{cats.map((c) => <Link key={c.id} to={c.to ?? `/shop?category=${c.id}`} className="flex items-center gap-3 rounded-xl py-2 pr-5 pl-3 font-bold hover:shadow-lift" style={{ background: c.tint }}><img src={c.image} alt="" className="size-9 object-contain" />{c.name}</Link>)}</div></section>}
      {others.length > 0 && <section className="mb-7"><h2 className="mb-3 text-lg">Sellers, services and places</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{others.slice(0, 8).map((o) => <Link key={o.name} to={o.to} className="card flex items-center gap-3 p-3.5 hover:shadow-lift"><span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#e2f3e7] text-fresh"><Store className="size-5" /></span><span className="min-w-0"><b className="block truncate">{o.name}</b><span className="text-sm text-sub">{o.note}</span></span></Link>)}</div></section>}
      {none && error ? (
        <EmptyState icon={Search} title="Could not load search results" text={error.message || 'Please check your connection and try again.'} action={<Button onClick={reload}>Retry</Button>} />
      ) : none ? (
        <div className="space-y-8"><EmptyState icon={Search} title={`Nothing found for “${q}”`} text="Check the spelling or try a shorter word." action={<Button to="/categories">Browse categories</Button>} /><Chips icon={TrendingUp} title="Popular searches" items={popular} /></div>
      ) : found.length > 0 && <ProductBrowser products={found} />}
    </div>
  )
}
