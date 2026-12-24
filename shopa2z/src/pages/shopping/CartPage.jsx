import { ArrowRight, Heart, ShoppingCart, Trash2, Truck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { PageHead } from '@/components/common/PageHero'
import { EmptyState, ErrorNote, Price, ProgressBar, Skeleton, Stepper } from '@/components/common/ui'
import { CouponBox, useCoupon } from '@/components/products/CouponBox'
import { PriceLines } from '@/components/products/OrderSummary'
import { productPath } from '@/components/products/ProductCard'
import { useShop } from '@/context/ShopContext'
import { usePageTitle } from '@/hooks/usePageTitle'
import { inr, plural } from '@/utils/format'
import { FREE_DELIVERY_ABOVE, calcTotals } from '@/utils/pricing'

export default function CartPage() {
  usePageTitle('Cart')
  const { items, loading, cartLoading, cartError, syncCart, setQty, remove, toggleWish, wished, blocked } = useShop()
  const { coupons, coupon, loading: couponLoading, error: couponError } = useCoupon(items)
  const totals = calcTotals(items, coupon)
  const left = FREE_DELIVERY_ABOVE - totals.subtotal
  if (loading || (cartLoading && !items.length)) return <div className="wrap py-10"><Skeleton /></div>
  if (!items.length) return <div className="wrap py-8"><PageHead title="Your Cart" /><EmptyState icon={ShoppingCart} title="Your cart is empty" text="Add something fresh, or see what is on offer today." action={<div className="flex flex-wrap justify-center gap-3"><Button to="/shop">Start shopping</Button><Button to="/deals" variant="outline">See today&apos;s deals</Button></div>} /></div>
  const act = 'inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-sm font-bold text-sub hover:bg-mist hover:text-ink'
  return (
    <div className="wrap py-8">
      <PageHead title="Your Cart" text={plural(items.length, 'item')} />
      {cartError && <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#f5c2c7] bg-[#fdeeee] px-4 py-3 text-sm font-medium text-[#7d0d15]" role="alert"><span>{cartError}</span><Button size="sm" variant="outline" onClick={syncCart}>Retry sync</Button></div>}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div>
          <div className="card mb-4 p-4"><p className="mb-2 flex items-center gap-2 text-sm font-semibold"><Truck className="size-5 text-fresh" />{left > 0 ? `Add ${inr(left)} more for free delivery` : 'You have free delivery'}</p><ProgressBar value={(totals.subtotal / FREE_DELIVERY_ABOVE) * 100} label="Progress to free delivery" /></div>
          <ul className="card divide-y divide-line">
            {items.map((i) => (
              <li key={i.id} className="flex gap-4 p-4 sm:p-5">
                <Link to={productPath(i)} className="grid size-24 shrink-0 place-items-center rounded-xl border border-line p-1.5 sm:size-28"><img src={i.image} alt={i.name} className="max-h-full max-w-full object-contain" /></Link>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap justify-between gap-x-4"><Link to={productPath(i)} className="font-bold hover:text-fresh">{i.name}</Link><span className="num text-lg font-extrabold">{inr(i.price * i.qty)}</span></div>
                  <p className="text-sm text-sub">Sold by {i.sellerName}</p><Price size="sm" price={i.price} mrp={i.mrp} green={i.kind === 'produce'} /> <span className="text-sm text-sub">per {i.unit}</span>
                  {i.stock < i.qty && <p className="mt-1 text-sm font-bold text-[#97101a]">{i.stock ? `Only ${i.stock} left. Lower the quantity.` : 'Out of stock. Remove it to continue.'}</p>}
                  {i.status !== 'Live' && <p className="mt-1 text-sm font-bold text-[#97101a]">No longer for sale. Remove it to continue.</p>}
                  <div className="mt-3 flex flex-wrap items-center gap-2"><Stepper value={i.qty} onChange={(q) => setQty(i.id, q)} label={`Quantity of ${i.name}`} /><button className={act} onClick={() => { if (!wished(i.id)) toggleWish(i); remove(i.id) }}><Heart className="size-4" />Move to wishlist</button><button className={act} onClick={() => remove(i.id)} aria-label={`Remove ${i.name}`}><Trash2 className="size-4" />Remove</button></div>
                </div>
              </li>
            ))}
          </ul>
          <Button to="/shop" variant="ghost" className="mt-4">Continue Shopping</Button>
        </div>
        <aside className="card space-y-5 p-5 lg:sticky lg:top-[142px]"><h2 className="text-xl">Price details</h2><CouponBox items={items} coupons={coupons} coupon={coupon} loading={couponLoading} loadError={couponError} /><PriceLines totals={totals} coupon={coupon} />
          {totals.savings + totals.discount > 0 && <p className="rounded-xl bg-[#e2f3e7] px-4 py-2.5 text-sm font-bold text-[#0d5a2a]">You save {inr(totals.savings + totals.discount)} on this order</p>}
          {blocked && <ErrorNote>Fix the items marked in red to continue.</ErrorNote>}
          {blocked ? <Button size="lg" full disabled>Proceed to Checkout</Button> : <Button to="/checkout" variant="gold" size="lg" full iconRight={ArrowRight}>Proceed to Checkout</Button>}
        </aside>
      </div>
    </div>
  )
}
