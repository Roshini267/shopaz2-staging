import { Heart } from 'lucide-react'
import { Button } from '@/components/common/Button'
import { EmptyState, Skeleton } from '@/components/common/ui'
import { DashHead } from '@/components/layout/DashboardLayout'
import { ProductCard } from '@/components/products/ProductCard'
import { useShop } from '@/context/ShopContext'
import { usePageTitle } from '@/hooks/usePageTitle'
import { plural } from '@/utils/format'

export default function WishlistPage() {
  usePageTitle('Wishlist')
  const { wishlist, products, loading, cartLoading, cartError, syncCart } = useShop()
  const saved = wishlist.map((id) => products.find((p) => p.id === id)).filter(Boolean)
  return (
    <>
      <DashHead title="Wishlist" text={saved.length ? plural(saved.length, 'saved item') : undefined} />
      {cartError && <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#f5c2c7] bg-[#fdeeee] px-4 py-3 text-sm font-medium text-[#7d0d15]"><span>{cartError}</span><Button size="sm" variant="outline" onClick={syncCart}>Retry sync</Button></div>}
      {loading || (cartLoading && !saved.length) ? <Skeleton /> : saved.length ? <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">{saved.map((p) => <div key={p.id} className="flex flex-col"><ProductCard product={p} /><p className={`mt-1.5 text-center text-sm font-bold ${p.stock > 5 ? 'text-leaf' : p.stock ? 'text-[#8a5200]' : 'text-[#97101a]'}`}>{p.stock > 5 ? 'In stock' : p.stock ? `Only ${p.stock} left` : 'Out of stock'}</p></div>)}</div> : <EmptyState icon={Heart} title="Nothing saved yet" text="Tap the heart on any product to keep it here." action={<Button to="/shop">Browse products</Button>} />}
    </>
  )
}
