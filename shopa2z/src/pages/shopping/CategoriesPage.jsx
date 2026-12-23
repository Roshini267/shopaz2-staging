import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { PageHead } from '@/components/common/PageHero'
import { useShop } from '@/context/ShopContext'
import { categories } from '@/data/categories'
import { usePageTitle } from '@/hooks/usePageTitle'
import { plural } from '@/utils/format'

export default function CategoriesPage() {
  usePageTitle('All categories')
  const { products } = useShop()
  const count = (id) => products.filter((p) => p.category === id && p.status === 'Live').length
  return (
    <div className="wrap py-8">
      <PageHead title="All Categories" text="From fresh vegetables to furniture, find it by category." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {categories.map((c) => (
          <article key={c.id} className="group relative overflow-hidden rounded-2xl p-5 transition hover:shadow-lift" style={{ background: c.tint }}>
            <div className="relative z-[1] max-w-[62%]">
              <h2 className="text-xl"><Link to={c.to ?? `/shop?category=${c.id}`} className="after:absolute after:-inset-5 after:w-[400px]">{c.name}</Link></h2><p className="mt-1 text-sm text-[#404440]">{c.blurb}</p>
              <p className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-brand">{c.to ? 'Explore' : plural(count(c.id), 'product')}<ArrowRight className="size-4 transition group-hover:translate-x-1" /></p>
            </div>
            <img src={c.image} alt="" className="absolute right-4 bottom-4 size-24 object-contain transition group-hover:scale-110" />
            {c.popular && <div className="relative z-[2] mt-3 flex max-w-[62%] flex-wrap gap-1.5">{c.popular.map((p) => <Link key={p} to={`/search?q=${encodeURIComponent(p)}`} className="rounded-full bg-white/75 px-2.5 py-1 text-xs font-semibold hover:bg-white">{p}</Link>)}</div>}
          </article>
        ))}
        <article className="hero-bg flex flex-col justify-between rounded-2xl p-5 text-white"><div><h2 className="text-xl">More on ShopA2Z</h2><p className="mt-1 text-sm text-white/80">Group buying, rewards and today&apos;s deals</p></div><div className="mt-4 flex flex-wrap gap-2"><Button to="/community" size="sm" variant="gold">Group buy</Button><Button to="/rewards" size="sm" variant="light">Rewards</Button><Button to="/deals" size="sm" variant="light">Deals</Button></div></article>
      </div>
    </div>
  )
}
