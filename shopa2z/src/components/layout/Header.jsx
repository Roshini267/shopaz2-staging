import { Box, ChevronDown, CircleUserRound, Heart, LayoutGrid, LogIn, LogOut, MapPin, Menu, ShoppingCart, UserPlus, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Logo } from '@/components/common/Logo'
import { roleLinks, profileLink } from '@/components/navigation/accountLinks'
import { Dropdown } from '@/components/navigation/Dropdown'
import { SearchBar } from '@/components/navigation/SearchBar'
import { useAuth } from '@/context/AuthContext'
import { useShop } from '@/context/ShopContext'
import { categories } from '@/data/categories'
import { mainNav } from '@/data/navigation'
import { ROLES } from '@/utils/roles'
import { LocationPicker } from './LocationPicker'

const ShortCut = ({ to, icon: Icon, label, count, className = '' }) => (
  <Link to={to} aria-label={count ? `${label}, ${count} items` : label} className={`relative flex flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[13px] font-medium hover:text-gold ${className}`}>
    <Icon className="size-[22px]" strokeWidth={1.8} />{label}
    {count > 0 && <span className="num absolute -top-1 right-0 grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-[11px] font-extrabold text-forest">{count}</span>}
  </Link>
)

function AccountMenu() {
  const { user } = useAuth()
  const item = 'flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-medium hover:bg-ivory'
  const links = user && [...roleLinks[user.role], ...(user.role === 'customer' ? [] : [profileLink])]
  return (
    <Dropdown align="right" width="w-64" buttonClass="flex items-center gap-2 rounded-lg p-1 text-sm font-medium hover:text-gold" button={<><CircleUserRound className="size-8" strokeWidth={1.4} /><span className="hidden max-w-28 truncate xl:block">{user ? user.name.split(' ')[0] : 'My Account'}</span></>}>
      {user ? (
        <>
          <div className="mb-1 border-b border-line px-3 pt-1.5 pb-2.5"><p className="font-bold">{user.name}</p><p className="text-sm text-sub">{ROLES[user.role].label}</p></div>
          {links.map(([l, to, Icon]) => <Link key={l} to={to} className={item}><Icon className="size-[18px] text-fresh" />{l}</Link>)}
          <Link to="/logout" className={`${item} mt-1 border-t border-line text-[#97101a]`}><LogOut className="size-[18px]" />Log out</Link>
        </>
      ) : (
        <><Link to="/login" className={item}><LogIn className="size-[18px] text-fresh" />Log in</Link><Link to="/register" className={item}><UserPlus className="size-[18px] text-fresh" />Create account</Link></>
      )}
    </Dropdown>
  )
}

const CategoryMenu = () => (
  <Dropdown width="w-[520px]" buttonClass="flex min-h-10 items-center gap-2.5 rounded-xl bg-gold px-4 text-[15px] font-bold text-forest hover:bg-[#ffd55e]" button={<><Menu className="size-5" />All Categories</>}>
    <div className="grid grid-cols-2">{categories.map((c) => <Link key={c.id} to={c.to ?? `/shop?category=${c.id}`} className="flex items-center gap-3 rounded-lg px-2.5 py-2 text-[15px] font-medium hover:bg-ivory"><span className="grid size-9 place-items-center rounded-lg" style={{ background: c.tint }}><img src={c.image} alt="" className="size-6 object-contain" /></span>{c.name}</Link>)}</div>
    <Link to="/categories" className="mt-1 block rounded-lg border-t border-line px-3 py-2.5 text-center font-bold text-fresh hover:bg-ivory">View all categories</Link>
  </Dropdown>
)

function MobileDrawer({ open, onClose }) {
  const { user } = useAuth()
  const { place } = useShop()
  useEffect(() => {
    if (!open) return
    const esc = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', esc)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', esc); document.body.style.overflow = '' }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[60] xl:hidden" role="dialog" aria-modal="true" aria-label="Menu">
      <button aria-label="Close menu" className="absolute inset-0 bg-forest/60" onClick={onClose} />
      <div className="absolute inset-y-0 left-0 w-[86%] max-w-sm overflow-y-auto bg-white text-ink shadow-lift">
        <div className="hero-bg flex items-center justify-between p-4 text-white"><Logo className="h-10" /><button autoFocus onClick={onClose} aria-label="Close menu" className="rounded-lg p-2 hover:bg-white/10"><X className="size-6" /></button></div>
        <div className="p-4">
          <LocationPicker className="mb-3 flex w-full items-center gap-3 rounded-xl bg-ivory p-3 text-left"><MapPin className="size-5 text-fresh" /><span><span className="block text-xs text-sub">Deliver to</span><b>{place.city} {place.pincode}</b></span></LocationPicker>
          {user && <div className="mb-3 rounded-xl border border-line p-2"><p className="px-2 pt-1 pb-2 text-sm text-sub">{user.name}, {ROLES[user.role].label}</p>{roleLinks[user.role].map(([l, to, Icon]) => <Link key={l} to={to} className="flex items-center gap-3 rounded-lg px-2 py-2.5 font-semibold hover:bg-ivory"><Icon className="size-5 text-fresh" />{l}</Link>)}</div>}
          <nav aria-label="Mobile">
            <Link to="/categories" className="flex items-center gap-3 rounded-lg px-2 py-3 font-bold hover:bg-ivory"><LayoutGrid className="size-5 text-fresh" />All Categories</Link>
            {mainNav.map((n) => n.items ? (
              <details key={n.label} className="group border-t border-line"><summary className="flex list-none items-center gap-3 px-2 py-3 font-bold">{n.icon && <n.icon className="size-5 text-fresh" />}<span className="flex-1">{n.label}</span><ChevronDown className="size-5 transition group-open:rotate-180" /></summary><div className="pb-2 pl-4">{n.items.map((i) => <Link key={i.label} to={i.to} className="flex items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-ivory"><i.icon className="size-[18px] text-sub" />{i.label}</Link>)}</div></details>
            ) : <Link key={n.label} to={n.to} className="flex items-center gap-3 border-t border-line px-2 py-3 font-bold hover:bg-ivory">{n.icon && <n.icon className="size-5 text-fresh" />}{n.label}</Link>)}
          </nav>
          {user ? <Link to="/logout" className="mt-3 flex items-center gap-3 px-2 py-3 font-bold text-[#97101a]"><LogOut className="size-5" />Log out</Link> : <Link to="/login" className="mt-4 block rounded-xl bg-brand py-3 text-center font-bold text-white">Log in or create account</Link>}
        </div>
      </div>
    </div>
  )
}

export function Header() {
  const [menu, setMenu] = useState(false)
  const { count, wishlist, place } = useShop()
  const loc = useLocation()
  useEffect(() => setMenu(false), [loc])
  const navCls = 'flex min-h-10 items-center gap-2 text-[15px] font-semibold whitespace-nowrap hover:text-gold'
  return (
    <header className="sticky top-0 z-50 bg-[linear-gradient(180deg,#06281f,#073b2c)] text-white shadow-md">
      <div className="wrap flex h-[68px] items-center gap-3 lg:gap-7">
        <button onClick={() => setMenu(true)} aria-label="Open menu" className="-ml-2 rounded-lg p-2 hover:bg-white/10 xl:hidden"><Menu className="size-6" /></button>
        <Logo className="h-10 sm:h-12" />
        <LocationPicker className="hidden items-center gap-2.5 text-left hover:text-gold lg:flex"><MapPin className="size-6" strokeWidth={1.8} /><span className="text-[13px] leading-tight">Deliver to<b className="flex items-center gap-1 text-[15px]">{place.city}<ChevronDown className="size-4" /></b></span></LocationPicker>
        <SearchBar className="hidden flex-1 md:block" />
        <div className="ml-auto flex items-center gap-1 lg:gap-3">
          <ShortCut to="/orders" icon={Box} label="Orders" className="hidden lg:flex" /><ShortCut to="/wishlist" icon={Heart} label="Wishlist" count={wishlist.length} className="hidden sm:flex" /><ShortCut to="/cart" icon={ShoppingCart} label="Cart" count={count} />
          <AccountMenu />
        </div>
      </div>
      <div className="wrap pb-3 md:hidden"><SearchBar /></div>
      <div className="hidden border-t border-white/10 xl:block">
        <nav className="wrap flex h-[54px] items-center justify-between gap-5" aria-label="Main">
          <CategoryMenu />
          {mainNav.map((n) => {
            const inside = <>{n.icon && <n.icon className={`size-[18px] ${n.color}`} fill="currentColor" fillOpacity=".25" />}{n.label}</>
            const on = n.to === '/' ? loc.pathname === '/' : n.to && loc.pathname.startsWith(n.to)
            const mark = on ? 'text-gold border-b-[3px] border-gold' : 'border-b-[3px] border-transparent'
            return n.items ? <Dropdown key={n.label} items={n.items} align={n.label === 'More' ? 'right' : 'left'} buttonClass={`${navCls} ${mark}`} button={inside} /> : <NavLink key={n.label} to={n.to} className={`${navCls} ${mark}`}>{inside}</NavLink>
          })}
        </nav>
      </div>
      <MobileDrawer open={menu} onClose={() => setMenu(false)} />
    </header>
  )
}
