import { Suspense } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { Skeleton } from '@/components/common/ui'
import { roleLinks } from '@/components/navigation/accountLinks'
import { useAuth } from '@/context/AuthContext'
import { ROLES } from '@/utils/roles'

/** Sidebar shell for customer, farmer, seller, delivery and admin areas. */
export function DashboardLayout({ area }) {
  const { user } = useAuth()
  const loc = useLocation()
  const links = roleLinks[area]
  const here = loc.pathname + loc.search
  const active = links.find(([, to]) => to === here) ?? links.find(([, to]) => to === loc.pathname) ?? links.find(([, to]) => to !== '/admin' && loc.pathname.startsWith(to))
  return (
    <div className="-mb-16 bg-ivory pb-10">
      <div className="wrap grid gap-6 py-6 lg:grid-cols-[236px_minmax(0,1fr)] lg:py-8">
        <aside className="lg:sticky lg:top-[142px] lg:self-start">
          <div className="hero-bg hidden rounded-t-2xl px-5 py-4 text-white lg:block"><p className="truncate font-bold">{user?.name ?? 'Guest'}</p><p className="text-sm text-gold">{user ? ROLES[user.role].label : 'Shopping without an account'}</p></div>
          <nav aria-label="Section" className="no-bar -mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:block lg:rounded-b-2xl lg:border lg:border-t-0 lg:border-line lg:bg-white lg:p-2">
            {links.map((l) => {
              const [label, to, Icon] = l
              const on = l === active
              return <Link key={label} to={to} aria-current={on ? 'page' : undefined} className={`flex min-h-11 shrink-0 items-center gap-3 rounded-xl px-3.5 text-[15px] font-semibold ${on ? 'bg-brand text-white lg:shadow-[inset_4px_0_0_var(--color-gold)]' : 'bg-white text-[#404440] hover:bg-ivory lg:bg-transparent'}`}><Icon className={`size-[18px] ${on ? 'text-gold' : 'text-fresh'}`} />{label}</Link>
            })}
          </nav>
        </aside>
        <div className="min-w-0"><Suspense fallback={<Skeleton rows={4} />}><Outlet /></Suspense></div>
      </div>
    </div>
  )
}

export const DashHead = ({ title, text, children }) => (
  <div className="mb-5 flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-[26px] leading-tight sm:text-[30px]">{title}</h1>{text && <p className="mt-1 text-sub">{text}</p>}</div>{children && <div className="flex flex-wrap gap-2">{children}</div>}</div>
)
