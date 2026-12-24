import { ArrowRight, FolderX } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { PageHead } from '@/components/common/PageHero'
import { DemoNote, EmptyState, Skeleton } from '@/components/common/ui'
import { useShop } from '@/context/ShopContext'
import { categories as categoryMeta } from '@/data/categories'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useQuery } from '@/hooks/useQuery'
import { unwrapList } from '@/services/adapters'
import { USE_MOCK } from '@/services/apiClient'
import { categoryApi } from '@/services/commerceService'
import { plural } from '@/utils/format'

const FALLBACK_CAT_IMAGE = '/assets/images/catalog/cat-bag.webp'
const FALLBACK_TINT = '#f1f5f2'
const metaBySlug = new Map(categoryMeta.map((c) => [c.id, c]))
const exploreTiles = categoryMeta.filter((c) => c.to)

export default function CategoriesPage() {
  usePageTitle('All categories')
  const { products, loading: productsLoading, error: productsError, reload: reloadProducts } = useShop()
  const catQuery = useQuery(
    async () => {
      if (USE_MOCK) return categoryMeta
      const res = await categoryApi.list({ limit: 100 })
      const apiItems = unwrapList(res).map((c) => {
        const slug = String(c.slug ?? c.id ?? '').toLowerCase()
        const meta = metaBySlug.get(slug)
        return {
          id: slug || c.id || c._id,
          name: c.name ?? meta?.name ?? 'Category',
          image: c.image || meta?.image || FALLBACK_CAT_IMAGE,
          tint: meta?.tint ?? FALLBACK_TINT,
          blurb: c.description || meta?.blurb || 'Explore products in this category',
          popular: meta?.popular,
          to: undefined,
        }
      })
      return apiItems
    },
    [],
    ['categories'],
  )

  const count = (id) => products.filter((p) => p.category === id && p.status === 'Live').length
  const isLoading = catQuery.loading || (USE_MOCK && productsLoading)
  const items = catQuery.data ? (USE_MOCK ? catQuery.data : [...catQuery.data, ...exploreTiles]) : []

  const retryAll = () => {
    catQuery.reload()
    if (productsError) reloadProducts()
  }

  return (
    <div className="wrap py-8">
      <PageHead title="All Categories" text="From fresh vegetables to furniture, find it by category." />
      {USE_MOCK && !isLoading && <DemoNote className="mb-5">Showing development fixture categories (VITE_USE_MOCK=true).</DemoNote>}

      {isLoading ? (
        <Skeleton rows={4} />
      ) : catQuery.error ? (
        <EmptyState
          icon={FolderX}
          title="Could not load categories"
          text={catQuery.error.message || 'We could not reach the server to load categories. Please try again.'}
          action={<Button onClick={retryAll}>Retry</Button>}
        />
      ) : !catQuery.data?.length ? (
        <EmptyState
          icon={FolderX}
          title="No categories available"
          text="There are no active categories to display right now."
          action={<Button to="/shop" variant="outline">Browse shop</Button>}
        />
      ) : (
        <>
          {productsError && !products.length && (
            <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#f5c2c7] bg-[#fdeeee] px-4 py-3 text-sm font-medium text-[#7d0d15]">
              <span>Categories loaded, but live product counts could not be fetched.</span>
              <Button size="sm" variant="outline" onClick={reloadProducts}>Retry counts</Button>
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((c) => (
              <article key={c.id} className="group relative overflow-hidden rounded-2xl p-5 transition hover:shadow-lift" style={{ background: c.tint }}>
                <div className="relative z-[1] max-w-[62%]">
                  <h2 className="text-xl"><Link to={c.to ?? `/shop?category=${c.id}`} className="after:absolute after:inset-0">{c.name}</Link></h2>
                  <p className="mt-1 text-sm text-[#404440]">{c.blurb}</p>
                  <p className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-brand">
                    {c.to ? 'Explore' : productsLoading ? 'Loading…' : plural(count(c.id), 'product')}
                    <ArrowRight className="size-4 transition group-hover:translate-x-1" />
                  </p>
                </div>
                <img
                  src={c.image}
                  onError={(e) => { if (!e.currentTarget.dataset.fb) { e.currentTarget.dataset.fb = '1'; e.currentTarget.src = FALLBACK_CAT_IMAGE } }}
                  alt=""
                  className="absolute right-4 bottom-4 size-24 object-contain transition group-hover:scale-110"
                />
                {c.popular && <div className="relative z-[2] mt-3 flex max-w-[62%] flex-wrap gap-1.5">{c.popular.map((p) => <Link key={p} to={`/search?q=${encodeURIComponent(p)}`} className="rounded-full bg-white/75 px-2.5 py-1 text-xs font-semibold hover:bg-white">{p}</Link>)}</div>}
              </article>
            ))}
            <article className="hero-bg flex flex-col justify-between rounded-2xl p-5 text-white">
              <div><h2 className="text-xl">More on ShopEZ</h2><p className="mt-1 text-sm text-white/80">Group buying, rewards and today&apos;s deals</p></div>
              <div className="mt-4 flex flex-wrap gap-2"><Button to="/community" size="sm" variant="gold">Group buy</Button><Button to="/rewards" size="sm" variant="light">Rewards</Button><Button to="/deals" size="sm" variant="light">Deals</Button></div>
            </article>
          </div>
        </>
      )}
    </div>
  )
}
