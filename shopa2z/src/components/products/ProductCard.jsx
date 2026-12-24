import { Heart, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Price, Stars } from '@/components/common/ui'
import { Button } from '@/components/common/Button'
import { useShop } from '@/context/ShopContext'
import { compact, discountOf, inr } from '@/utils/format'

/** Illustrated catalogue art fills its frame, so it needs a little breathing room. */
const FALLBACK_IMG = '/assets/images/catalog/cat-bag.webp'
const isArt = (p) => (p.image || '').startsWith('/assets/images/catalog/')
const handleImgError = (e) => {
  if (e.currentTarget.dataset.fallbackApplied) return
  e.currentTarget.dataset.fallbackApplied = '1'
  e.currentTarget.src = FALLBACK_IMG
}
export const productPath = (p) => (p.kind === 'produce' ? `/produce/${p.id}` : `/product/${p.id}`)

export function WishButton({ product, className = '' }) {
  const { wished, toggleWish } = useShop()
  const on = wished(product.id)
  return <button onClick={() => toggleWish(product)} aria-pressed={on} aria-label={`${on ? 'Remove' : 'Save'} ${product.name} ${on ? 'from' : 'to'} wishlist`} className={`grid size-10 place-items-center rounded-full bg-white/95 text-[#444944] shadow-card hover:text-[#c2202c] ${className}`}><Heart className={`size-5 ${on ? 'fill-[#d92533] text-[#d92533]' : ''}`} /></button>
}

/** Card used in deals, listings, search and similar products. */
export function ProductCard({ product: p, compactView }) {
  const { add } = useShop()
  const off = discountOf(p)
  return (
    <article className="card group relative flex h-full flex-col p-3.5 transition hover:-translate-y-0.5 hover:shadow-lift sm:p-4">
      {off > 0 && <span className="num absolute top-2.5 right-2.5 z-[2] rounded-full bg-badge px-2.5 py-1 text-[13px] leading-none font-bold text-white">-{off}%</span>}
      {!compactView && <WishButton product={p} className="absolute top-2 left-2 z-[2]" />}
      <Link to={productPath(p)} className="flex flex-1 flex-col after:absolute after:inset-0">
        <div className="relative mb-3 aspect-[5/4]"><img src={p.image || FALLBACK_IMG} onError={handleImgError} alt={p.name} loading="lazy" className={`absolute inset-0 size-full object-contain transition duration-300 group-hover:scale-105 ${isArt(p) ? 'p-[9%]' : ''} ${p.stock ? '' : 'opacity-50'}`} /></div>
        <h3 className="line-clamp-2 text-[15px] leading-snug font-bold">{p.name}</h3>
        <span className="mt-1"><Price price={p.price} mrp={p.mrp} green={p.kind === 'produce'} />{p.kind === 'produce' && <span className="text-sm font-semibold"> / {p.unit}</span>}</span>
        <span className="mt-1.5"><Stars value={p.rating} count={p.reviews ? compact(p.reviews) : null} /></span>
      </Link>
      {!compactView && (p.stock ? <Button size="sm" variant="green" full className="relative z-[1] mt-3" onClick={() => add(p)}>Add to Cart</Button> : <p className="mt-3 grid min-h-9 place-items-center rounded-lg bg-mist text-[13px] font-bold text-sub">Out of stock</p>)}
    </article>
  )
}

/** Farmer produce card, as in the "Fresh from our Farmers" row. */
export function ProduceCard({ product: p }) {
  const { add } = useShop()
  return (
    <article className="card group relative flex h-full flex-col p-3.5 transition hover:-translate-y-0.5 hover:shadow-lift sm:p-4">
      <Link to={productPath(p)} className="flex-1 after:absolute after:inset-0">
        <div className="relative mb-2 aspect-[5/3]"><img src={p.image || FALLBACK_IMG} onError={handleImgError} alt={p.name} loading="lazy" className={`absolute inset-0 size-full object-contain transition duration-300 group-hover:scale-105 ${isArt(p) ? 'p-[4%]' : ''}`} /></div>
        <h3 className="text-[15px] font-bold">{p.name}</h3><p className="text-[13px] text-[#404440]">{p.sub}</p>
      </Link>
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5"><p className="num text-[15px] font-semibold whitespace-nowrap"><span className="text-lg font-extrabold text-leaf">{inr(p.price)}</span> / {p.unit}</p>{p.stock ? <button onClick={() => add(p)} aria-label={`Add ${p.name} to cart`} className="relative z-[1] inline-flex min-h-9 items-center gap-1 rounded-lg bg-leaf px-2.5 text-sm font-bold text-white hover:bg-[#0f6326] active:scale-95">Add <Plus className="size-4" strokeWidth={3} /></button> : <span className="text-sm font-bold text-sub">Sold out</span>}</div>
    </article>
  )
}
export const ProductGrid = ({ products }) => <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">{products.map((p) => <ProductCard key={p.id} product={p} />)}</div>
