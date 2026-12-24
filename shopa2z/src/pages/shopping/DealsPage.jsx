import { Flame } from 'lucide-react'
import { Button } from '@/components/common/Button'
import { PageHero } from '@/components/common/PageHero'
import { ProductBrowser } from '@/components/products/ProductBrowser'
import { useShop } from '@/context/ShopContext'
import { usePageTitle } from '@/hooks/usePageTitle'
import { USE_MOCK } from '@/services/apiClient'
import { discountOf } from '@/utils/format'

export default function DealsPage() {
  usePageTitle('Deals')
  const { products } = useShop()
  return (
    <>
      <PageHero eyebrow="Deals" title="Today's" accent="Best Deals" text={USE_MOCK ? 'Save 25% or more. Use code WELCOME10 at checkout for another 10% off, up to ₹200.' : 'Save 25% or more across eligible products. Apply active coupons at checkout.'}><Button to="/community" variant="gold" icon={Flame}>Group buy for less</Button></PageHero>
      <div className="wrap py-8"><ProductBrowser products={products.filter((p) => p.status === 'Live' && discountOf(p) >= 25)} /></div>
    </>
  )
}
