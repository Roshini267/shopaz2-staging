import { useSearchParams } from 'react-router-dom'
import { PageHead } from '@/components/common/PageHero'
import { ProductBrowser } from '@/components/products/ProductBrowser'
import { useShop } from '@/context/ShopContext'
import { categories } from '@/data/categories'
import { usePageTitle } from '@/hooks/usePageTitle'

export default function ProductListPage() {
  const [params] = useSearchParams()
  const { products } = useShop()
  const c = categories.find((x) => x.id === params.get('category'))
  const store = params.get('seller') && products.find((p) => p.sellerId === params.get('seller'))?.sellerName
  const title = store || c?.name || 'Shop All Products'
  usePageTitle(title)
  return (
    <div className="wrap py-8">
      <PageHead title={title} text={store ? 'Everything from this seller' : c?.blurb ?? 'Electronics, fashion, farm produce and more'} crumbs={c || store ? [{ label: 'Shop', to: '/shop' }, { label: title }] : [{ label: 'Shop' }]} />
      <ProductBrowser products={products.filter((p) => p.status === 'Live')} />
    </div>
  )
}
