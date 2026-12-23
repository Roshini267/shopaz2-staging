import { ArrowRight, BadgeIndianRupee, Camera, ChartLine, ClipboardCheck, Handshake, Leaf, MapPin, Sprout, Truck, UserPlus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { PageHero } from '@/components/common/PageHero'
import { Async, DemoNote, SectionTitle, Stars } from '@/components/common/ui'
import { ProduceCard } from '@/components/products/ProductCard'
import { useAuth } from '@/context/AuthContext'
import { useShop } from '@/context/ShopContext'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useQuery } from '@/hooks/useQuery'
import { marketService, userService } from '@/services'
import { inr, plural } from '@/utils/format'

const steps = [[UserPlus, 'Register', 'Tell us about your farm. It takes about five minutes.'], [Camera, 'Add your produce', 'Take a photo, set the quantity and choose your price.'], [ClipboardCheck, 'Accept orders', 'Pack what is ordered. We tell you what to send.'], [BadgeIndianRupee, 'Get paid', 'Your earnings show up after delivery.']]
const benefits = [[Handshake, 'Sell directly', 'No middlemen between you and the buyer.'], [ChartLine, 'Know the market', 'Compare mandi prices before you set yours.'], [Truck, 'Delivery handled', 'Our partner collects from your farm gate.'], [Leaf, 'You set the price', 'Change it any time, from your phone.']]

export default function FarmerHomePage() {
  usePageTitle('Farmer Marketplace')
  const { products } = useShop()
  const { user } = useAuth()
  const produce = products.filter((p) => p.kind === 'produce' && p.status === 'Live')
  const prices = useQuery(() => marketService.overview('Kuppam'))
  const farmers = useQuery(() => userService.list({ role: 'farmer', status: 'Active' }), [], ['users'])
  const sell = user?.role === 'farmer' ? '/farmer/add-produce' : '/farmer/register'
  return (
    <>
      <PageHero eyebrow="Farmer Marketplace" title="Fresh from the field." accent="Fair for the farmer." text="Buy vegetables and fruit straight from the people who grow them, or sell your own harvest at your price." image="/assets/images/home/hero-farmer-mobile.webp" imageClass="object-[50%_8%]">
        <Button to={user?.role === 'farmer' ? '/farmer/dashboard' : '/farmer/register'} variant="gold" size="lg" icon={Sprout}>{user?.role === 'farmer' ? 'Go to my dashboard' : 'Join as Farmer'}</Button><Button to={sell} variant="light" size="lg" icon={Camera}>Sell Your Produce</Button>
      </PageHero>
      <div className="wrap space-y-12 pt-9">
        <section><SectionTitle title="Popular Produce" icon={Sprout} sub="Picked fresh and packed the same morning." to="/shop?category=fresh" linkLabel="View All Fresh Produce" /><div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-6">{produce.slice(0, 12).map((p) => <ProduceCard key={p.id} product={p} />)}</div></section>
        <section><SectionTitle title="Market Prices" sub="Kuppam market, per kg" to="/market-prices" linkLabel="See All Prices" />
          <Async query={prices} rows={1}>{(list) => <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">{list.slice(0, 5).map((c) => <li key={c.commodityId}><Link to={`/market-prices?crop=${c.commodityId}`} className="card flex items-center gap-3 p-4 hover:shadow-lift"><img src={c.image} alt="" className="size-12 object-contain" /><span><span className="block text-sm">{c.name}</span><b className="num text-lg">{inr(c.modal)}</b> <span className={`num text-sm font-bold ${c.change >= 0 ? 'text-leaf' : 'text-deal'}`}>{c.change >= 0 ? '▲' : '▼'} {Math.abs(c.change)}%</span></span></Link></li>)}</ul>}</Async><DemoNote className="mt-3">Sample prices, not live mandi rates.</DemoNote></section>
        <section><SectionTitle title="Nearby Farmers" sub="Chittoor district" />
          <Async query={farmers}>{(list) => <ul className="grid gap-4 md:grid-cols-3">{list.map((u) => { const theirs = produce.filter((p) => p.sellerId === u.id); return <li key={u.id} className="card group relative p-5 hover:shadow-lift"><div className="flex items-center gap-4"><span className="grid size-14 place-items-center rounded-full bg-[#e2f3e7] text-xl font-extrabold text-leaf">{u.name.split(' ').map((w) => w[0]).join('').slice(0, 2)}</span><div><h3 className="text-lg"><Link to={`/shop?seller=${u.id}`} className="after:absolute after:inset-0">{u.name}</Link></h3><p className="flex items-center gap-1 text-sm text-sub"><MapPin className="size-4" />{u.village ?? 'Village not added'}, {u.district ?? u.state}</p></div></div><div className="mt-4 flex items-center justify-between"><div className="flex -space-x-2">{theirs.slice(0, 4).map((p) => <img key={p.id} src={p.image} alt={p.name} className="size-10 rounded-full border border-line bg-white object-contain p-1" />)}</div><span className="text-right text-sm"><Stars value={theirs.length ? 4.6 : 0} /><span className="block text-sub">{plural(theirs.length, 'listing')}</span></span></div></li> })}</ul>}</Async></section>
        <section className="rounded-3xl bg-ivory p-6 sm:p-9"><SectionTitle title="How It Works" /><ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{steps.map(([I, t, d], i) => <li key={t}><div className="flex items-center gap-3"><span className="num grid size-9 place-items-center rounded-full bg-gold font-extrabold">{i + 1}</span><I className="size-7 text-fresh" /></div><h3 className="mt-3 text-lg">{t}</h3><p className="mt-1 text-[#404440]">{d}</p></li>)}</ol></section>
        <section><SectionTitle title="Why Farmers Choose ShopA2Z" /><ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{benefits.map(([I, t, d]) => <li key={t} className="card p-5"><I className="size-9 text-[#d9860a]" strokeWidth={1.7} /><h3 className="mt-3 text-lg">{t}</h3><p className="mt-1 text-sub">{d}</p></li>)}</ul></section>
        <section className="hero-bg flex flex-wrap items-center justify-between gap-5 rounded-3xl p-7 text-white sm:p-10"><div><h2 className="text-[28px]">Have a harvest ready?</h2><p className="mt-1 text-lg text-white/85">List it today and set your own price.</p></div><Button to={sell} variant="gold" size="lg" iconRight={ArrowRight}>Sell Your Produce</Button></section>
      </div>
    </>
  )
}
