import { Clock, LayoutGrid, Search, Store } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { categories } from '@/data/categories'
import { useShop } from '@/context/ShopContext'
import { searchText } from '@/services'
import { inr } from '@/utils/format'

export function SearchBar({ className = '' }) {
  const [params] = useSearchParams()
  const { pathname } = useLocation()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const { products, recent, addRecent } = useShop()
  const go = useNavigate()
  const box = useRef(null)

  useEffect(() => { setQ(pathname === '/search' ? params.get('q') ?? '' : ''); setOpen(false) }, [pathname, params])
  useEffect(() => {
    const out = (e) => !box.current?.contains(e.target) && setOpen(false)
    document.addEventListener('pointerdown', out)
    return () => document.removeEventListener('pointerdown', out)
  }, [])

  const options = useMemo(() => {
    const t = q.trim().toLowerCase()
    if (!t) return recent.map((r) => ({ key: `r-${r}`, label: r, icon: Clock, run: () => search(r) }))
    const live = products.filter((p) => p.status === 'Live')
    const cats = categories.filter((c) => c.name.toLowerCase().includes(t)).slice(0, 2).map((c) => ({ key: c.id, label: c.name, note: 'Category', icon: LayoutGrid, run: () => go(c.to ?? `/shop?category=${c.id}`) }))
    const sellers = [...new Map(live.map((p) => [p.sellerId, p.sellerName]))].filter(([, n]) => n.toLowerCase().includes(t)).slice(0, 2).map(([id, n]) => ({ key: id, label: n, note: 'Seller', icon: Store, run: () => go(`/shop?seller=${id}`) }))
    const found = live.filter((p) => searchText(p).includes(t)).slice(0, 6).map((p) => ({ key: p.id, label: p.name, note: inr(p.price), image: p.image, run: () => { addRecent(p.name); go(p.kind === 'produce' ? `/produce/${p.id}` : `/product/${p.id}`) } }))
    return [...cats, ...sellers, ...found]
  }, [q, recent, products]) // eslint-disable-line react-hooks/exhaustive-deps

  function search(text) {
    const t = text.trim()
    if (!t) return
    addRecent(t); setOpen(false); go(`/search?q=${encodeURIComponent(t)}`)
  }
  const keys = (e) => {
    if (e.key === 'Escape') setOpen(false)
    if (['ArrowDown', 'ArrowUp'].includes(e.key) && options.length) {
      e.preventDefault(); setOpen(true)
      setActive((a) => (a + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length)
    }
  }
  const submit = (e) => {
    e.preventDefault()
    if (open && options[active]) { options[active].run(); setOpen(false) } else search(q)
  }
  return (
    <form ref={box} onSubmit={submit} role="search" className={`relative ${className}`}>
      <input value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(-1) }} onFocus={() => setOpen(true)} onKeyDown={keys} role="combobox" aria-expanded={open && options.length > 0} aria-controls="search-options" aria-activedescendant={active >= 0 ? `so-${active}` : undefined} aria-label="Search products, farmers, services and more" autoComplete="off" placeholder="Search for products, farmers, services and more..." className="h-11 w-full rounded-xl bg-white pr-14 pl-4 text-[15px] text-ink placeholder:text-[#6d726d] focus:outline-3 focus:outline-gold/70" />
      <button aria-label="Search" className="absolute inset-y-0 right-0 grid w-13 place-items-center rounded-r-xl rounded-l-lg bg-gold text-forest hover:bg-[#ffd55e]"><Search className="size-5" strokeWidth={2.6} /></button>
      {open && options.length > 0 && (
        <ul id="search-options" role="listbox" className="absolute inset-x-0 top-full z-50 mt-2 max-h-[70dvh] animate-pop overflow-y-auto rounded-xl bg-white p-1.5 text-ink shadow-lift">
          {!q.trim() && <li className="px-3 py-1.5 text-xs font-bold text-sub" role="presentation">Recent searches</li>}
          {options.map((o, i) => (
            <li key={o.key} id={`so-${i}`} role="option" aria-selected={i === active} onPointerMove={() => active !== i && setActive(i)} onClick={() => { o.run(); setOpen(false) }} className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 ${i === active ? 'bg-ivory' : ''}`}>
              {o.image ? <img src={o.image} alt="" className="size-8 object-contain" /> : <o.icon className="mx-1.5 size-5 text-sub" />}<span className="flex-1 truncate">{o.label}</span><span className="text-sm text-sub">{o.note}</span>
            </li>
          ))}
        </ul>
      )}
    </form>
  )
}
