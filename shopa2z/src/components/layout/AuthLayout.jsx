import { Leaf, ShieldCheck, Truck } from 'lucide-react'
import { Suspense } from 'react'
import { Outlet } from 'react-router-dom'
import { Logo } from '@/components/common/Logo'

const points = [[Leaf, 'Fresh produce, direct from farmers'], [Truck, 'Everything from A to Z, delivered'], [ShieldCheck, 'Quality checked sellers']]

export function AuthLayout() {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-brand text-white lg:block">
        <img src="/assets/images/home/hero-farmer-mobile.webp" alt="A smiling farmer beside a crate of fresh vegetables" className="absolute inset-0 size-full object-cover object-[62%_50%]" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(6_40_31/.82)_0%,rgb(6_40_31/.12)_38%,rgb(6_40_31/.94)_88%)]" />
        <div className="relative flex h-full flex-col justify-between p-10 xl:p-14">
          <Logo className="h-16 self-start" />
          <div>
            <p className="text-[42px] leading-[1.05] font-extrabold tracking-tight xl:text-[52px]">Everything You Need.<br /><span className="text-gold">One Destination.</span></p>
            <ul className="mt-6 space-y-3 text-lg">{points.map(([I, t]) => <li key={t} className="flex items-center gap-3"><I className="size-5 text-gold" />{t}</li>)}</ul>
          </div>
        </div>
      </aside>
      <main className="flex flex-col bg-ivory">
        <div className="hero-bg px-5 py-4 lg:hidden"><Logo className="h-12" /></div>
        <div className="flex flex-1 items-center justify-center p-5 py-8 sm:p-8"><div className="card w-full max-w-[460px] p-6 sm:p-8"><Suspense fallback={null}><Outlet /></Suspense></div></div>
      </main>
    </div>
  )
}
