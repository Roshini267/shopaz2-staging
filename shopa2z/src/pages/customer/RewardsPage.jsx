import { Copy, Gift, IndianRupee, Share2, TicketPercent } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/common/Button'
import { Async, DemoNote, EmptyState } from '@/components/common/ui'
import { DashHead } from '@/components/layout/DashboardLayout'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useQuery } from '@/hooks/useQuery'
import { REWARD_OFFERS, couponService, rewardService } from '@/services'
import { date, inr } from '@/utils/format'

export default function RewardsPage() {
  usePageTitle('Rewards')
  const { user } = useAuth()
  const toast = useToast()
  const [busy, setBusy] = useState('')
  const q = useQuery(() => rewardService.list({ userId: user.id }).then((r) => r.sort((a, b) => new Date(b.date) - new Date(a.date))), [user.id], ['rewards'])
  const coupons = useQuery(() => couponService.list({ ownerId: user.id }), [user.id], ['coupons'])
  const points = (q.data ?? []).reduce((s, r) => s + r.points, 0)
  const code = `EZ-${user.name.split(' ')[0].toUpperCase()}-${(user.phone || '000').slice(-3)}`
  const copy = async (text, what) => { try { await navigator.clipboard.writeText(text); toast.success(`${what} copied`) } catch { toast.error(`Copy did not work. ${what}: ${text}`) } }
  const redeem = async (o) => { setBusy(o.id); try { const c = await rewardService.redeem(user.id, o.id); toast.success(`Your coupon is ${c.id}`, { label: 'Use it', to: '/cart' }) } catch (e) { toast.error(e.message) } setBusy('') }
  return (
    <>
      <DashHead title="ShopEZ Rewards" text="Earn 1 point for every ₹100 you spend. Points arrive after delivery." />
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="hero-bg rounded-2xl p-6 text-white"><p className="text-white/80">Your points</p><p className="num mt-1 text-[54px] leading-none font-extrabold text-gold">{q.data ? points.toLocaleString('en-IN') : '–'}</p><p className="mt-3 flex items-center gap-2"><IndianRupee className="size-4" />Worth up to {inr(points * 0.5)} in coupons</p></section>
        <section className="card p-6"><h2 className="flex items-center gap-2 text-xl"><Share2 className="size-5 text-fresh" />Invite a friend</h2><p className="mt-1.5 text-sub">You both get 150 points after their first delivered order.</p><div className="mt-4 flex gap-2"><span className="field num font-extrabold tracking-wider">{code}</span><Button variant="outline" icon={Copy} onClick={() => copy(code, 'Referral code')}>Copy</Button></div><DemoNote className="mt-3">Referral tracking starts once the backend is connected.</DemoNote></section>
      </div>
      <h2 className="mt-8 mb-3 text-xl">Available offers</h2>
      <div className="grid gap-4 md:grid-cols-3">{REWARD_OFFERS.map((o) => <article key={o.id} className="card flex flex-col p-5"><TicketPercent className="size-8 text-[#c48a00]" /><h3 className="mt-3 text-lg">{o.label}</h3><p className="mt-1 mb-4 flex-1 text-sm text-sub">On orders above {inr(o.minimum)}</p><Button full variant={points >= o.cost ? 'gold' : 'outline'} disabled={points < o.cost} busy={busy === o.id} onClick={() => redeem(o)}>{points >= o.cost ? `Redeem ${o.cost} points` : `${o.cost - points} more points`}</Button></article>)}</div>
      {coupons.data?.length > 0 && <><h2 className="mt-8 mb-3 text-xl">My coupons</h2><ul className="grid gap-3 sm:grid-cols-2">{coupons.data.map((c) => <li key={c.id} className={`flex items-center gap-4 rounded-xl border-2 border-dashed p-4 ${c.used ? 'border-line text-sub' : 'border-fresh bg-[#f2f9f3]'}`}><span className="flex-1"><b className="num block text-lg">{c.id}</b><span className="text-sm">{c.label}{c.used && ' (used)'}</span></span>{!c.used && <Button size="sm" variant="outline" onClick={() => copy(c.id, 'Coupon')}>Copy</Button>}</li>)}</ul></>}
      <section className="mt-8 rounded-2xl bg-[#fff9e6] p-5"><h2 className="text-xl">How cashback works</h2><p className="mt-1.5 max-w-3xl text-[#404440]">Cashback comes as points, not cash. Turn points into a coupon above, then apply it in your cart. Each coupon works once and points from cancelled orders are not added.</p></section>
      <h2 className="mt-8 mb-3 text-xl">Points history</h2>
      <Async query={q} empty={<EmptyState icon={Gift} title="No points yet" text="Place an order to earn your first points." />}>{(list) => <ul className="card divide-y divide-line px-5">{list.map((r) => <li key={r.id} className="flex items-center justify-between gap-4 py-3.5"><span><b className="block font-semibold">{r.label}</b><span className="text-sm text-sub">{date(r.date)}</span></span><span className={`num text-lg font-extrabold ${r.points > 0 ? 'text-leaf' : 'text-deal'}`}>{r.points > 0 ? '+' : '−'}{Math.abs(r.points)}</span></li>)}</ul>}</Async>
    </>
  )
}
