import { House, LayoutGrid, Leaf, Package, ShoppingCart } from 'lucide-react'
import { Suspense, useEffect } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { Skeleton } from '@/components/common/ui'
import { useShop } from '@/context/ShopContext'
import { Footer } from './Footer'
import { Header } from './Header'

export function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (!hash) { window.scrollTo({ top: 0, behavior: 'instant' }); return undefined }
    const t = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView(), 250)
    return () => clearTimeout(t)
  }, [pathname, hash])
  return null
}

const tabs = [['Home', '/', House], ['Categories', '/categories', LayoutGrid], ['Farmers', '/farmers', Leaf], ['Orders', '/orders', Package], ['Cart', '/cart', ShoppingCart]]

function BottomNav() {
  const { count } = useShop()
  return (
    <nav aria-label="Quick" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
      {tabs.map(([l, to, Icon]) => <NavLink key={l} to={to} end={to === '/'} className={({ isActive }) => `relative flex min-h-15 flex-col items-center justify-center gap-0.5 text-xs font-semibold ${isActive ? 'text-leaf' : 'text-[#444944]'}`}><Icon className="size-[22px]" />{l}{l === 'Cart' && count > 0 && <span className="num absolute top-1.5 left-1/2 ml-2 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-gold px-1 text-[11px] font-extrabold text-forest">{count}</span>}</NavLink>)}
    </nav>
  )
}

export function SiteLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only z-[90] rounded-lg bg-gold px-4 py-2 font-bold text-forest focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Skip to content</a>
      <Header />
      <main id="main" className="flex-1"><Suspense fallback={<div className="wrap py-10"><Skeleton rows={4} /></div>}><Outlet /></Suspense></main>
      <Footer />
      <BottomNav />
    </div>
  )
}
