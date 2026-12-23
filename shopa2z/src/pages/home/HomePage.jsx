import { ArrowRight, BadgeIndianRupee, Clock3, Flame, Gift, Handshake, Headphones, Landmark, Leaf, Plane, RotateCcw, ShieldCheck, ShoppingCart, Sprout, Store, Truck, Zap } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { SectionTitle, Skeleton } from '@/components/common/ui'
import { CategoryTile } from '@/components/products/CategoryTile'
import { ProduceCard, ProductCard } from '@/components/products/ProductCard'
import { Rail } from '@/components/products/Rail'
import { StoreBadges } from '@/components/common/StoreBadges'
import { useShop } from '@/context/ShopContext'
import { categories } from '@/data/categories'
import { usePageTitle } from '@/hooks/usePageTitle'

const img = (n) => `/assets/images/home/${n}.webp`
const trust = [[Leaf, 'Fair Price', 'for Farmers', 'text-[#5ecb6b]'], [ShieldCheck, 'Quality Checked', 'Products', 'text-gold'], [Truck, 'Safe & Reliable', 'Delivery', 'text-[#7fe0b0]'], [Headphones, 'Easy Returns &', 'Support', 'text-gold']]

const slides = [
  { id: 'main' },
  { id: 'travel', image: img('promo-travel'), eyebrow: 'Travel & Booking', title: 'Plan the trip.', accent: 'Pack light.', text: 'Compare buses, trains, flights, hotels and packages in one place.', cta: ['Explore Travel', '/travel', Plane] },
  { id: 'temple', image: img('promo-temple'), eyebrow: 'Temple & Spiritual', title: 'Your yatra,', accent: 'well prepared.', text: 'Temple guides, official booking links and pilgrimage packages.', cta: ['Discover Temples', '/temples', Landmark] },
  { id: 'stores', image: img('promo-stores'), eyebrow: 'Local Stores', title: 'The shops you know,', accent: 'now online.', text: 'Support kiranas, bakeries, pharmacies and more around you.', cta: ['Explore Nearby', '/local-stores', Store] },
]

function Hero() {
  const [i, setI] = useState(0)
  const s = slides[i]
  return (
    <section className="relative overflow-hidden bg-[#06281f] text-white" aria-roledescription="carousel" aria-label="Highlights">
      {i === 0 ? (
        <>
          <picture><source media="(max-width: 1023px)" srcSet={img('hero-farmer-mobile')} /><img src={img('hero-farmer')} alt="A farmer standing with a crate of fresh vegetables in his field" fetchPriority="high" className="absolute right-0 bottom-0 h-[250px] w-full object-cover object-[60%_40%] sm:h-[300px] md:h-full md:w-[70%] lg:w-[65%] lg:object-left" /></picture>
          <div className="absolute inset-0 bg-[linear-gradient(180deg,#06281f_54%,transparent_78%)] md:bg-[linear-gradient(90deg,#06281f_32%,rgb(6_40_31/.55)_46%,transparent_60%)]" />
        </>
      ) : (
        <div key={s.id} className="hero-bg absolute inset-0"><img src={s.image} alt="" className="absolute right-0 bottom-0 h-[230px] w-full object-cover [mask-image:linear-gradient(180deg,transparent,#000_45%)] md:h-full md:w-[56%] md:[mask-image:linear-gradient(90deg,transparent,#000_50%)]" /></div>
      )}
      <div className="wrap relative grid min-h-[620px] items-start gap-8 py-9 sm:min-h-[640px] md:min-h-[410px] md:items-center lg:grid-cols-[1fr_auto]">
        <div className="max-w-[440px]">
          <p className="mb-3 text-[13px] font-semibold tracking-[.2em] uppercase sm:text-sm">{i === 0 ? "India's all-in-one marketplace" : s.eyebrow}</p>
          {i === 0 ? (
            <h1 className="leading-[1.08]"><span className="block text-[54px] leading-none sm:text-[68px]">Shop<span className="text-gold">A2Z</span></span><span className="mt-1 block text-[30px] sm:text-[38px]">Everything You Need. <span className="block text-gold">One Destination.</span></span></h1>
          ) : <h1 className="text-[40px] leading-[1.05] sm:text-[54px]">{s.title}<span className="block text-gold">{s.accent}</span></h1>}
          <p className="mt-3 text-base sm:text-lg">{i === 0 ? 'Shop • Fresh from Farmers • Local Stores • Travel • Temple Information • And More' : s.text}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            {i === 0 ? <><Button to="/shop" variant="gold" size="lg" icon={ShoppingCart} iconRight={ArrowRight}>Start Shopping</Button><Button to="/farmer/register" variant="light" size="lg" icon={Leaf} className="bg-[#06281f]/50">Join as Farmer</Button></> : <Button to={s.cta[1]} variant="gold" size="lg" icon={s.cta[2]} iconRight={ArrowRight}>{s.cta[0]}</Button>}
          </div>
        </div>
        {i === 0 && <ul className="hidden w-[232px] space-y-2.5 rounded-2xl bg-white/12 p-3 backdrop-blur-md lg:block">{trust.map(([I, a, b, c]) => <li key={a} className="flex items-center gap-4 rounded-xl bg-[#0a3324]/85 px-4 py-3.5 text-[15px] leading-tight font-semibold"><I className={`size-7 shrink-0 ${c}`} strokeWidth={1.8} /><span>{a}<br />{b}</span></li>)}</ul>}
      </div>
      <div className="absolute inset-x-0 bottom-1 z-10 flex justify-center">{slides.map((x, k) => <button key={x.id} onClick={() => setI(k)} aria-label={`Show slide ${k + 1} of ${slides.length}`} aria-current={k === i} className="grid h-8 w-7 place-items-center"><span className={`block h-2.5 rounded-full transition-all ${k === i ? 'w-6 bg-white' : 'w-2.5 bg-white/55'}`} /></button>)}</div>
    </section>
  )
}

function Countdown() {
  const left = () => { const e = new Date(); e.setHours(24, 0, 0, 0); return Math.max(0, Math.floor((e - Date.now()) / 1000)) }
  const [s, setS] = useState(left)
  useEffect(() => { const t = setInterval(() => setS(left()), 1000); return () => clearInterval(t) }, [])
  const parts = [[Math.floor(s / 3600), 'h'], [Math.floor(s / 60) % 60, 'm'], [s % 60, 's']]
  return <div className="flex items-center gap-2 text-[15px]" role="timer" aria-label="Deals end at midnight"><Clock3 className="size-[18px] text-deal" /><span className="font-medium">Deal Ends In</span>{parts.map(([n, u], k) => <span key={u} className="flex items-center gap-2">{k > 0 && <b>:</b>}<span className="num rounded-lg bg-[#fde0e2] px-2.5 py-1 font-extrabold text-deal">{String(n).padStart(2, '0')} <small className="font-bold">{u}</small></span></span>)}</div>
}

const promos = [
  { title: 'Farmer Marketplace', lines: ['Sell your produce directly.', 'Get fair market prices.'], cta: 'Explore Farmer Zone', to: '/farmers', icon: Leaf, image: img('promo-farmer'), bg: 'linear-gradient(120deg,#e4f5e2,#f0f9ec 55%,#dcefd8)', ink: 'text-[#2c9a35]', btn: 'bg-[#1b7f2b] hover:bg-[#146622]', mask: 'left' },
  { title: 'Travel & Booking', lines: ['Bus, Train, Flights,', 'Hotels & Travel Packages.'], cta: 'Plan a Trip', to: '/travel', icon: Plane, image: img('promo-travel'), bg: 'linear-gradient(160deg,#dcecff,#cfe4fd)', ink: 'text-[#2b8be8]', btn: 'bg-[#1469c7] hover:bg-[#0f57a6]', wide: true },
  { title: 'Temple & Spiritual', lines: ['Darshan info, official links', '& Pilgrimage packages.'], cta: 'View Darshan Info', to: '/temples', icon: Landmark, image: img('promo-temple'), bg: 'linear-gradient(120deg,#f1e5fa,#eadff6 60%,#e0d9ee)', ink: 'text-[#e08a1e]', btn: 'bg-[#51238c] hover:bg-[#411a74]' },
  { title: 'Local Stores', lines: ['Discover and support', 'nearby businesses.'], cta: 'Explore Nearby', to: '/local-stores', icon: Store, image: img('promo-stores'), bg: 'linear-gradient(120deg,#ffeed8,#fff4e4 60%,#fbe7cb)', ink: 'text-[#dd7a12]', btn: 'bg-[#a35c00] hover:bg-[#874c00]' },
]
const Promo = ({ p }) => (
  <Link to={p.to} className="group relative isolate block min-h-[208px] overflow-hidden rounded-2xl p-5 transition hover:shadow-lift" style={{ background: p.bg }}>
    <img src={p.image} alt="" className={`absolute right-0 bottom-0 -z-10 transition duration-500 group-hover:scale-[1.03] ${p.wide ? 'w-[62%] [mask-composite:intersect] [mask-image:linear-gradient(90deg,transparent,#000_38%),linear-gradient(180deg,transparent,#000_30%)]' : 'h-[96%] w-auto [mask-composite:intersect] [mask-image:linear-gradient(90deg,transparent,#000_30%),linear-gradient(180deg,transparent,#000_22%)]'}`} />
    <h3 className="flex items-center gap-2.5 text-xl"><p.icon className={`size-6 ${p.ink}`} fill="currentColor" fillOpacity=".28" />{p.title}</h3>
    <p className="mt-2.5 text-[15px] leading-snug font-medium">{p.lines[0]}<br />{p.lines[1]}</p>
    <span className={`mt-7 inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-[15px] font-bold text-white ${p.btn}`}>{p.cta}<ArrowRight className="size-[18px] transition group-hover:translate-x-1" /></span>
  </Link>
)

const why = [[Handshake, 'Direct from', 'Farmers', 'text-[#d9860a]'], [ShieldCheck, 'Quality', 'Assurance', 'text-[#1f9a45]'], [RotateCcw, 'Easy', 'Returns', 'text-[#e0600d]'], [BadgeIndianRupee, 'Fair', 'Prices', 'text-[#5a41b8]'], [Truck, 'Reliable', 'Delivery', 'text-[#d9860a]'], [Leaf, 'Support', 'Local Business', 'text-[#1f9a45]'], [Zap, 'Group Buy &', 'Bulk Deals', 'text-[#d9860a]'], [Gift, 'Rewards', '& Cashback', 'text-[#d32f3c]']]
const strip = ['fashion', 'electronics', 'fresh', 'home', 'beauty', 'toys', 'sports', 'auto', 'travel', 'temple'].map((id) => categories.find((c) => c.id === id))

export default function HomePage() {
  usePageTitle('')
  const { products, loading } = useShop()
  const live = products.filter((p) => p.status === 'Live')
  const deals = live.filter((p) => p.deal)
  const fresh = live.filter((p) => p.kind === 'produce').sort((a, b) => a.id.localeCompare(b.id)).slice(0, 6)
  const newest = live.filter((p) => p.kind === 'produce' && p.isNew).slice(0, 6)
  const featured = live.filter((p) => !p.deal && p.kind === 'product' && p.stock > 0).sort((a, b) => b.rating * Math.log(b.reviews + 1) - a.rating * Math.log(a.reviews + 1)).slice(0, 8)
  const popular = ['mobiles', 'furniture', 'appliances', 'books', 'two-wheelers', 'spiritual'].map((id) => categories.find((c) => c.id === id))
  return (
    <>
      <Hero />
      <div className="wrap space-y-12 pt-8">
        <section>
          <SectionTitle title="Shop by Category" to="/categories" linkLabel="View All Categories" />
          <div className="grid grid-cols-4 gap-x-3 gap-y-5 sm:grid-cols-6 lg:grid-cols-12">
            <CategoryTile to="/shop" name="For You" tint="#ffeae0" image="/assets/images/catalog/cat-bag.webp" />
            {strip.map((c) => <CategoryTile key={c.id} {...c} to={c.to ?? `/shop?category=${c.id}`} />)}
            <CategoryTile to="/categories" name="More" tint="#ebe4fb"><span className="grid grid-cols-2 gap-1.5">{[1, 2, 3, 4].map((x) => <span key={x} className="size-3.5 rounded bg-[#6b45c4]" />)}</span></CategoryTile>
          </div>
        </section>
        <section aria-label="Marketplaces" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{promos.map((p) => <Promo key={p.title} p={p} />)}</section>
        <section>
          <SectionTitle title="Today’s Best Deals" icon={Flame} iconClass="text-[#f0641e] fill-[#ffb03b]" to="/deals" linkLabel="View All Deals"><Countdown /></SectionTitle>
          {loading ? <Skeleton rows={2} /> : <Rail label="Today's best deals">{[...deals, ...featured.slice(0, 4)].map((p) => <ProductCard key={p.id} product={p} compactView />)}</Rail>}
        </section>
        <section>
          <SectionTitle title="Fresh from our Farmers" icon={Sprout} sub="Farm-fresh vegetables, fruits and more at the right price." to="/shop?category=fresh" linkLabel="View All Fresh Produce" />
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-6">{(newest.length ? [...newest, ...fresh].slice(0, 6) : fresh).map((p) => <ProduceCard key={p.id} product={p} />)}</div>
        </section>
        <section>
          <SectionTitle title="Featured Products" sub="Picks that customers rate highly." to="/shop" linkLabel="View All Products" />
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">{featured.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </section>
        <section>
          <SectionTitle title="Why ShopA2Z?" />
          <ul className="grid grid-cols-2 gap-y-7 sm:grid-cols-4 lg:grid-cols-8">{why.map(([I, a, b, c]) => <li key={a + b} className="flex flex-col items-center gap-2.5 border-line px-2 text-center text-[15px] leading-tight font-bold lg:border-l lg:first:border-0"><I className={`size-9 ${c}`} strokeWidth={1.7} /><span>{a}<br />{b}</span></li>)}</ul>
        </section>
        <section className="hero-bg relative overflow-hidden rounded-3xl text-white">
          <div className="grid items-center gap-x-8 md:grid-cols-[340px_1fr] lg:grid-cols-[380px_1fr_auto]">
            <img src={img('app-phones')} alt="ShopA2Z on two phones" className="order-last w-full max-w-[380px] self-end justify-self-center [mask-composite:intersect] [mask-image:linear-gradient(90deg,transparent,#000_9%,#000_90%,transparent),linear-gradient(180deg,transparent,#000_8%)] md:order-first" />
            <div className="px-6 pt-8 md:px-0 md:py-8"><h2 className="text-[28px] leading-tight sm:text-[34px]">Get the <span className="text-gold">ShopA2Z</span> App</h2><p className="mt-2 mb-5 max-w-md text-lg">Shop, buy from farmers, and plan travel and temple visits. All in one app.</p><StoreBadges /></div>
            <Link to="/app" className="mr-12 hidden flex-col items-center gap-2 text-[15px] font-semibold lg:flex"><span className="rounded-xl bg-white p-3"><QRCodeSVG value={`${window.location.origin}/app`} size={104} fgColor="#0b241c" title="QR code for the app page" /></span>Scan to Open</Link>
          </div>
        </section>
        <section>
          <SectionTitle title="Popular Categories for You" to="/categories" linkLabel="Explore All" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{popular.map((c) => <Link key={c.id} to={`/shop?category=${c.id}`} className="group flex items-center gap-5 rounded-2xl p-5 transition hover:shadow-lift" style={{ background: c.tint }}><img src={c.image} alt="" className="size-20 object-contain transition group-hover:scale-105" /><span><b className="block text-lg">{c.name}</b><span className="text-[#404440]">{c.blurb}</span></span></Link>)}</div>
        </section>
      </div>
    </>
  )
}
