import { SearchX, SlidersHorizontal, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { Modal } from '@/components/common/Modal'
import { EmptyState, Pagination, Skeleton } from '@/components/common/ui'
import { useShop } from '@/context/ShopContext'
import { categoryName, shopCategories } from '@/data/categories'
import { discountOf, inr, plural } from '@/utils/format'
import { ProductGrid } from './ProductCard'

const sorts = { popular: 'Most popular', low: 'Price: low to high', high: 'Price: high to low', rating: 'Highest rated', discount: 'Biggest discount', newest: 'Newest first' }
const sorters = {
  popular: (a, b) => b.reviews - a.reviews, low: (a, b) => a.price - b.price, high: (a, b) => b.price - a.price, rating: (a, b) => b.rating - a.rating || b.reviews - a.reviews,
  discount: (a, b) => discountOf(b) - discountOf(a), newest: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
}
const bands = [['Under ₹200', '', '200'], ['₹200 to ₹1,000', '200', '1000'], ['₹1,000 to ₹5,000', '1000', '5000'], ['₹5,000 to ₹20,000', '5000', '20000'], ['Above ₹20,000', '20000', '']]
const PER_PAGE = 12
const Group = ({ title, children }) => <fieldset className="border-t border-line py-4 first:border-0 first:pt-0"><legend className="float-left mb-2.5 w-full font-bold">{title}</legend><div className="clear-both">{children}</div></fieldset>
const Row = ({ type = 'radio', label, note, ...p }) => <label className="flex cursor-pointer items-center gap-2.5 py-1.5 text-[15px]"><input type={type} className="size-[17px] accent-brand" {...p} /><span className="flex-1">{label}</span>{note != null && <span className="num text-sm text-sub">{note}</span>}</label>

/** Filter sidebar, sorting and pages. All choices live in the URL, so a filtered view can be shared. */
export function ProductBrowser({ products, lockCategory, emptyText = 'Try removing a filter.' }) {
  const [params, setParams] = useSearchParams()
  const [sheet, setSheet] = useState(false)
  const { loading, error, reload } = useShop()
  const get = (k) => params.get(k) ?? ''
  const brands = params.getAll('brand')
  const update = (changes) => {
    const n = new URLSearchParams(params)
    Object.entries(changes).forEach(([k, v]) => { n.delete(k); [].concat(v).filter(Boolean).forEach((x) => n.append(k, x)) })
    if (!('page' in changes)) n.delete('page')
    setParams(n, { replace: true, preventScrollReset: true })
  }
  const category = get('category'), min = get('min'), max = get('max'), rating = get('rating'), discount = get('discount'), sort = sorts[get('sort')] ? get('sort') : 'popular', stock = get('stock'), seller = get('seller')
  const uniqueProducts = useMemo(() => [...new Map(products.map((p) => [p.id, p])).values()], [products])
  const inCategory = useMemo(() => uniqueProducts.filter((p) => (!category || p.category === category) && (!seller || p.sellerId === seller)), [uniqueProducts, category, seller])
  const found = useMemo(() => {
    const minN = min !== '' ? +min : null
    const maxN = max !== '' ? +max : null
    return inCategory
      .filter((p) => (!brands.length || brands.includes(p.brand))
        && (minN === null || p.price >= minN)
        && (maxN === null || p.price <= maxN)
        && (!rating || p.rating >= +rating)
        && (!discount || discountOf(p) >= +discount)
        && (!stock || p.stock > 0))
      .sort(sorters[sort])
  }, [inCategory, params]) // eslint-disable-line react-hooks/exhaustive-deps
  const brandList = Object.entries(inCategory.reduce((m, p) => (p.brand ? { ...m, [p.brand]: (m[p.brand] ?? 0) + 1 } : m), {})).sort()
  const pages = Math.ceil(found.length / PER_PAGE)
  const page = Math.min(Math.max(1, +get('page') || 1), pages || 1)
  const clear = () => update({ category: lockCategory ? category : '', brand: [], min: '', max: '', rating: '', discount: '', stock: '', seller: '' })

  const chips = [
    category && !lockCategory && [categoryName(category), { category: '' }], seller && [uniqueProducts.find((p) => p.sellerId === seller)?.sellerName ?? 'Seller', { seller: '' }],
    ...brands.map((b) => [b, { brand: brands.filter((x) => x !== b) }]), (min || max) && [`${min ? inr(min) : '₹0'} to ${max ? inr(max) : 'any'}`, { min: '', max: '' }], rating && [`${rating}★ and up`, { rating: '' }], discount && [`${discount}%+ off`, { discount: '' }], stock && ['In stock', { stock: '' }],
  ].filter(Boolean)

  const filters = (where) => (
    <div>
      {!lockCategory && <Group title="Category"><Row name={`${where}-cat`} label="All categories" checked={!category} onChange={() => update({ category: '', brand: [] })} />{shopCategories.map((c) => <Row key={c.id} name={`${where}-cat`} label={c.name} checked={category === c.id} onChange={() => update({ category: c.id, brand: [] })} />)}</Group>}
      <Group title="Price">
        {bands.map(([l, a, b]) => <Row key={l} name={`${where}-price`} label={l} checked={min === a && max === b} onChange={() => update({ min: a, max: b })} />)}
        <form key={min + max} className="mt-2 flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); const d = new FormData(e.target); const lo = d.get('min'); const hi = d.get('max'); if (lo && hi && +lo > +hi) return update({ min: hi, max: lo }); update({ min: lo, max: hi }) }}><input name="min" type="number" min="0" defaultValue={min} placeholder="Min" aria-label="Minimum price" className="field !px-2.5 !py-2" /><input name="max" type="number" min="0" defaultValue={max} placeholder="Max" aria-label="Maximum price" className="field !px-2.5 !py-2" /><Button type="submit" size="sm" variant="outline">Go</Button></form>
      </Group>
      <Group title="Customer rating">{[4.5, 4, 3].map((r) => <Row key={r} name={`${where}-rating`} label={`${r}★ and up`} checked={+rating === r} onChange={() => update({ rating: r })} />)}</Group>
      <Group title="Discount">{[50, 25, 10].map((d) => <Row key={d} name={`${where}-disc`} label={`${d}% off or more`} checked={+discount === d} onChange={() => update({ discount: d })} />)}</Group>
      {brandList.length > 1 && <Group title="Brand"><div className="max-h-56 overflow-y-auto">{brandList.map(([b, n]) => <Row key={b} type="checkbox" label={b} note={n} checked={brands.includes(b)} onChange={() => update({ brand: brands.includes(b) ? brands.filter((x) => x !== b) : [...brands, b] })} />)}</div></Group>}
      <Group title="Availability"><Row type="checkbox" label="In stock only" checked={!!stock} onChange={() => update({ stock: stock ? '' : '1' })} /></Group>
    </div>
  )
  if (loading) return <Skeleton rows={4} />
  if (error && !products.length) {
    return (
      <EmptyState
        icon={SearchX}
        title="Could not load products"
        text={error.message || 'We could not reach the product catalogue right now. Please try again.'}
        action={<Button onClick={reload}>Retry</Button>}
      />
    )
  }
  return (
    <div className="grid gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
      <aside className="card hidden self-start p-5 lg:block" aria-label="Filters">{filters('side')}</aside>
      <div>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <p className="mr-auto font-semibold" aria-live="polite">{plural(found.length, 'product')}</p>
          <Button variant="outline" size="sm" icon={SlidersHorizontal} className="lg:hidden" onClick={() => setSheet(true)}>Filters{chips.length ? ` (${chips.length})` : ''}</Button>
          <label className="flex items-center gap-2 text-sm"><span className="max-sm:sr-only">Sort by</span><select value={sort} onChange={(e) => update({ sort: e.target.value })} className="field !w-auto max-w-[170px] !py-2">{Object.entries(sorts).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        </div>
        {chips.length > 0 && <div className="mb-4 flex flex-wrap gap-2">{chips.map(([l, c]) => <button key={l} onClick={() => update(c)} aria-label={`Remove filter ${l}`} className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#e2f3e7] px-3.5 text-sm font-bold text-[#0d5a2a] hover:bg-[#d2ebd9]">{l}<X className="size-4" /></button>)}<button onClick={clear} className="px-2 text-sm font-bold text-sub underline hover:text-ink">Clear all</button></div>}
        {found.length ? <ProductGrid products={found.slice((page - 1) * PER_PAGE, page * PER_PAGE)} /> : <EmptyState icon={SearchX} title="No products match" text={emptyText} action={chips.length > 0 && <Button onClick={clear}>Clear filters</Button>} />}
        <Pagination page={page} pages={pages} onChange={(p) => { update({ page: p > 1 ? p : '' }); window.scrollTo({ top: 0, behavior: 'smooth' }) }} />
      </div>
      <Modal open={sheet} onClose={() => setSheet(false)} title="Filters">{filters('sheet')}<Button full onClick={() => setSheet(false)}>Show {plural(found.length, 'product')}</Button></Modal>
    </div>
  )
}
