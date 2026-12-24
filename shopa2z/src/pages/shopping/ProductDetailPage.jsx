import { BadgeCheck, MapPin, PackageX, RotateCcw, ShieldCheck, ShoppingCart, Store, Truck, Zap } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { Badge, Breadcrumbs, DetailList, EmptyState, Price, SectionTitle, Skeleton, Stars, Stepper } from '@/components/common/ui'
import { LocationPicker } from '@/components/layout/LocationPicker'
import { Gallery, Reviews } from '@/components/products/DetailParts'
import { ProductCard, WishButton } from '@/components/products/ProductCard'
import { Rail } from '@/components/products/Rail'
import { useShop } from '@/context/ShopContext'
import { categoryName } from '@/data/categories'
import { usePageTitle } from '@/hooks/usePageTitle'
import { productService } from '@/services'
import { USE_MOCK } from '@/services/apiClient'
import { compact, date, daysAhead, discountOf, inr } from '@/utils/format'

export default function ProductDetailPage() {
  const { id } = useParams()
  const { products, loading, add, place } = useShop()
  const [qty, setQty] = useState(1)
  const [fetched, setFetched] = useState(null)
  const [fetchBusy, setFetchBusy] = useState(false)
  const [fetchError, setFetchError] = useState(null)
  const [retryTick, setRetryTick] = useState(0)
  const go = useNavigate()
  const cached = products.find((x) => x.id === id || x.slug === id)
  const p = cached ?? (fetched && (fetched.id === id || fetched.slug === id) ? fetched : null)

  useEffect(() => {
    if (cached || loading) return undefined
    let active = true
    setFetchBusy(true)
    setFetchError(null)
    productService.get(id)
      .then((item) => { if (active) setFetched(item) })
      .catch((err) => { if (active) setFetchError(err) })
      .finally(() => { if (active) setFetchBusy(false) })
    return () => { active = false }
  }, [id, cached, loading, retryTick])

  const retryFetch = () => {
    setFetched(null)
    setFetchError(null)
    setRetryTick((t) => t + 1)
  }

  usePageTitle(p?.name)
  if (loading || fetchBusy) {
    return (
      <div className="wrap py-10" aria-busy="true">
        {retryTick > 0 && <p className="mb-3 text-sm font-semibold text-sub">Retrying product details…</p>}
        <Skeleton rows={4} />
      </div>
    )
  }
  if (!p) {
    const isTransient = Boolean(fetchError && fetchError.status !== 404)
    return (
      <div className="wrap py-14">
        <EmptyState
          heading="h1"
          icon={PackageX}
          title={isTransient ? 'Could not load product' : 'This product is not available'}
          text={isTransient ? (fetchError.message || 'We could not reach the server. Please try again.') : 'It may have been removed by the seller.'}
          action={
            isTransient ? (
              <div className="flex flex-wrap justify-center gap-3">
                <Button onClick={retryFetch}>Retry</Button>
                <Button to="/shop" variant="outline">Browse products</Button>
              </div>
            ) : (
              <Button to="/shop">Browse products</Button>
            )
          }
        />
      </div>
    )
  }
  if (p.kind === 'produce') return <Navigate to={`/produce/${p.id}`} replace />
  const off = discountOf(p)
  const similar = products.filter((x) => x.status === 'Live' && x.id !== p.id && x.category === p.category)
  const more = [...similar, ...products.filter((x) => x.status === 'Live' && x.id !== p.id && x.category !== p.category)].slice(0, 10)
  const warranty = p.warranty || p.specs?.Warranty || 'Standard seller warranty'
  const line = 'flex items-start gap-3'
  return (
    <div className="wrap py-8">
      <Breadcrumbs items={[{ label: categoryName(p.category), to: `/shop?category=${p.category}` }, { label: p.name }]} />
      <div className="grid gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-12">
        <Gallery key={p.id} product={p} />
        <div>
          {p.status !== 'Live' && <Badge tone="gold" className="mb-2">{p.status}: customers cannot see this yet</Badge>}
          <p className="font-semibold text-fresh">{p.brand}</p>
          <div className="flex items-start justify-between gap-4"><h1 className="text-[30px] leading-tight sm:text-[36px]">{p.name}</h1><WishButton product={p} className="shrink-0 border border-line" /></div>
          <div className="mt-2"><Stars value={p.rating} count={p.reviews ? `${compact(p.reviews)} ratings` : null} /></div>
          <div className="mt-4 flex flex-wrap items-center gap-3"><Price price={p.price} mrp={p.mrp} size="lg" />{off > 0 && <Badge tone="red" className="!text-sm">{off}% off</Badge>}</div>
          <p className="mt-1 text-sm text-sub">Price includes all taxes{off > 0 && `. You save ${inr(p.mrp - p.price)}`}</p>
          <p className="mt-4 text-base text-[#333733]">{p.description}</p>
          <p className={`mt-4 font-bold ${p.stock > 5 ? 'text-leaf' : p.stock ? 'text-[#8a5200]' : 'text-[#97101a]'}`}>{p.stock > 5 ? 'In stock' : p.stock ? `Only ${p.stock} left` : 'Out of stock'}</p>
          {p.stock > 0 && p.status === 'Live' && <div className="mt-4 flex flex-wrap items-center gap-3"><Stepper value={qty} onChange={setQty} max={Math.min(10, p.stock)} /><Button size="lg" variant="outline" icon={ShoppingCart} className="flex-1" onClick={() => add(p, qty)}>Add to Cart</Button><Button size="lg" variant="gold" icon={Zap} className="flex-1" onClick={() => go(`/checkout?buy=${p.id}&qty=${qty}`)}>Buy Now</Button></div>}
          <ul className="card mt-6 space-y-4 p-5 text-[15px]">
            <li className={line}><Truck className="mt-0.5 size-5 shrink-0 text-fresh" /><span><b>{p.price >= 499 ? 'Free delivery' : 'Delivery ₹40, free above ₹499'}</b><span className="block text-sub">Estimated by {date(daysAhead(4))}</span></span></li>
            <li className={line}><MapPin className="mt-0.5 size-5 shrink-0 text-fresh" /><span>Delivering to <b>{place.city} {place.pincode}</b> <LocationPicker className="font-bold text-fresh underline">Change</LocationPicker></span></li>
            <li className={line}><ShieldCheck className="mt-0.5 size-5 shrink-0 text-fresh" /><span><b>Warranty</b><span className="block text-sub">{warranty}</span></span></li>
            <li className={line}><RotateCcw className="mt-0.5 size-5 shrink-0 text-fresh" /><span><b>Easy returns</b><span className="block text-sub">Request a return within 7 days of delivery</span></span></li>
            <li className={line}><Store className="mt-0.5 size-5 shrink-0 text-fresh" /><span>Sold by <Link to={`/shop?seller=${p.sellerId}`} className="font-bold text-fresh hover:underline">{p.sellerName}</Link><span className="flex items-center gap-1 text-sub"><BadgeCheck className="size-4 text-fresh" />Verified on ShopEZ{USE_MOCK ? ' (demo)' : ''}</span></span></li>
          </ul>
        </div>
      </div>
      <div className="mt-12 grid gap-10">
        {p.specs && Object.keys(p.specs).length > 0 && <section className="max-w-3xl"><h2 className="mb-3 text-2xl">Specifications</h2><div className="card px-5 py-2"><DetailList items={{ Brand: p.brand, ...p.specs }} /></div></section>}
        <Reviews key={p.id} product={p} />
        {more.length > 0 && <section><SectionTitle title="Similar Products" to={`/shop?category=${p.category}`} linkLabel="View All" /><Rail label="Similar products">{more.map((x) => <ProductCard key={x.id} product={x} compactView />)}</Rail></section>}
      </div>
    </div>
  )
}
