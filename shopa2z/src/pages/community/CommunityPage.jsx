import { CalendarClock, HandCoins, Megaphone, PackageCheck, Users } from 'lucide-react'
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { ConfirmDialog, Modal } from '@/components/common/Modal'
import { PageHero } from '@/components/common/PageHero'
import { Async, Badge, DemoNote, ErrorNote, ProgressBar, SectionTitle, Status } from '@/components/common/ui'
import { EnquiryModal } from '@/components/forms/EnquiryModal'
import { TextField } from '@/components/forms/Fields'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { useForm } from '@/hooks/useForm'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useQuery } from '@/hooks/useQuery'
import { USE_MOCK } from '@/services/apiClient'
import { campaignService } from '@/services'
import { inr, plural } from '@/utils/format'

function JoinForm({ c, onDone }) {
  const { user } = useAuth()
  const max = c.target - c.joinedQty
  const f = useForm({ qty: '1' }, { qty: (v) => (Number.isInteger(+v) && +v >= 1 && +v <= max ? '' : `Enter a whole number from 1 to ${max}`) })
  const n = Math.max(0, +f.values.qty || 0)
  return <form noValidate className="space-y-4" onSubmit={f.submit(async (v) => { await campaignService.join(c.id, user.id, +v.qty); onDone() })}><p>{c.note}</p><TextField label={`How many (${c.unit})?`} type="number" min="1" max={max} {...f.field('qty')} /><p className="num rounded-xl bg-[#e2f3e7] p-4">Group price <b>{inr(n * c.groupPrice)}</b>. You save <b>{inr(n * (c.price - c.groupPrice))}</b>.</p><ErrorNote>{f.formError}</ErrorNote><Button type="submit" full size="lg" busy={f.busy}>Join group</Button><p className="text-sm text-sub">You pay only when the target is reached.</p></form>
}

export default function CommunityPage() {
  usePageTitle('Community buying')
  const { user } = useAuth()
  const toast = useToast()
  const go = useNavigate()
  const loc = useLocation()
  const [join, setJoin] = useState(null)
  const [leave, setLeave] = useState(null)
  const [idea, setIdea] = useState(null)
  const q = useQuery(() => campaignService.list(), [], ['campaigns'])
  const start = (c) => (user ? setJoin(c) : go('/login', { state: { from: loc.pathname } }))
  return (
    <>
      <PageHero eyebrow="Community Buying" title="Buy together." accent="Pay less." text="Join your neighbours to reach a target quantity and unlock the group price."><Button variant="gold" icon={Megaphone} onClick={() => setIdea({ kind: 'Group idea', title: 'Suggest a group', subject: 'A new group purchase' })}>Suggest a group</Button></PageHero>
      <div className="wrap space-y-10 py-8">
        <section>
          <SectionTitle title="Open Groups" icon={Users} />
          <Async query={q}>
            {(list) => (
              <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {list.map((c) => {
                  const mine = c.members.find((m) => m.userId === user?.id)
                  const days = Math.ceil((new Date(c.endsAt) - Date.now()) / 86400000)
                  const ended = days <= 0
                  const status = c.status === 'Active' && ended ? 'Closed' : c.status
                  return (
                    <li key={c.id} className="card flex flex-col p-5">
                      <div className="flex gap-4"><img src={c.image} alt="" className="size-24 shrink-0 object-contain" /><div className="flex-1"><div className="flex items-start justify-between gap-2"><h3 className="text-lg leading-snug">{c.title}</h3><Status value={status} /></div><p className="num mt-1"><b className="text-2xl text-leaf">{inr(c.groupPrice)}</b> <s className="text-sub">{inr(c.price)}</s> <span className="text-sm">/ {c.unit}</span></p><Badge tone="red" className="mt-1">{Math.round((1 - c.groupPrice / c.price) * 100)}% group discount</Badge></div></div>
                      <p className="my-4 flex-1 text-[15px] text-[#404440]">{c.note}</p>
                      <ProgressBar value={(c.joinedQty / c.target) * 100} label={`${c.title} progress`} />
                      <div className="num mt-2 flex justify-between text-sm"><span><b>{c.joinedQty}</b> of {c.target} {c.unit}</span><span className="flex items-center gap-1"><Users className="size-4" />{plural(c.participants, 'person', 'people')}</span></div>
                      <p className="mt-1 flex items-center gap-1.5 text-sm text-sub"><CalendarClock className="size-4" />{status === 'Active' ? `${plural(days, 'day')} left` : c.status === 'Successful' ? 'Target reached' : 'Ended'}</p>
                      <div className="mt-4">{mine ? <div className="flex items-center justify-between gap-3 rounded-xl bg-[#e2f3e7] py-2 pr-2 pl-4 text-sm"><b>You joined with {mine.qty} {c.unit}</b>{USE_MOCK && status === 'Active' && <Button size="sm" variant="ghost" onClick={() => setLeave(c)}>Leave</Button>}</div> : <Button full variant={status === 'Active' ? 'green' : 'outline'} disabled={status !== 'Active'} onClick={() => start(c)}>{status === 'Active' ? 'Join Group' : 'Closed'}</Button>}</div>
                    </li>
                  )
                })}
              </ul>
            )}
          </Async>
        </section>
        <section className="rounded-3xl bg-ivory p-6 sm:p-9"><SectionTitle title="How Group Buying Works" /><ol className="grid gap-6 sm:grid-cols-3">{[[Users, 'Join with your quantity', 'Pick a group and say how much you need.'], [HandCoins, 'Reach the target', 'Share it with neighbours. Everyone gets the same price.'], [PackageCheck, 'Get it delivered', 'Once the target is met, the seller packs and ships.']].map(([I, t, d], i) => <li key={t}><div className="flex items-center gap-3"><span className="num grid size-9 place-items-center rounded-full bg-gold font-extrabold">{i + 1}</span><I className="size-7 text-fresh" /></div><h3 className="mt-3 text-lg">{t}</h3><p className="mt-1 text-[#404440]">{d}</p></li>)}</ol></section>
        {USE_MOCK && <DemoNote>Demo groups. Joining changes the totals in this browser only, and no payment is taken.</DemoNote>}
      </div>
      <Modal open={!!join} onClose={() => setJoin(null)} title={`Join: ${join?.title ?? ''}`}>{join && <JoinForm c={join} onDone={() => { setJoin(null); toast.success('You are in the group') }} />}</Modal>
      <ConfirmDialog open={!!leave} onClose={() => setLeave(null)} title="Leave this group?" text="Your quantity is taken off the total. You can join again while the group is open." confirm="Leave group" cancel="Stay" onConfirm={async () => { await campaignService.leave(leave.id, user.id); setLeave(null); toast.success('You left the group') }} />
      <EnquiryModal target={idea} onClose={() => setIdea(null)} dateLabel="Needed by" />
    </>
  )
}
