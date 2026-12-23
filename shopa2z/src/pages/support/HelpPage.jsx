import { ChevronDown, CreditCard, Landmark, RotateCcw, Search, Sprout, Store, User } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/common/Button'
import { PageHero } from '@/components/common/PageHero'
import { EmptyState } from '@/components/common/ui'
import { faqTopics, faqs } from '@/data/support'
import { usePageTitle } from '@/hooks/usePageTitle'

const icons = [CreditCard, RotateCcw, Sprout, Store, Landmark, User]
export default function HelpPage() {
  usePageTitle('Help Centre')
  const [q, setQ] = useState('')
  const [topic, setTopic] = useState('')
  const list = faqs.filter((f) => (!topic || f.topic === topic) && `${f.q} ${f.a}`.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <>
      <PageHero eyebrow="Help Centre" title="How can we" accent="help?"><label className="relative w-full max-w-lg"><span className="sr-only">Search help topics</span><Search className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-sub" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search: refund, order, darshan..." className="h-13 w-full rounded-xl bg-white pr-4 pl-12 text-ink" /></label></PageHero>
      <div className="wrap max-w-5xl py-9">
        <ul className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-3">{faqTopics.map((t, i) => { const I = icons[i]; return <li key={t}><button onClick={() => setTopic(topic === t ? '' : t)} aria-pressed={topic === t} className={`flex min-h-20 w-full items-center gap-3 rounded-2xl border-2 p-4 text-left font-bold transition ${topic === t ? 'border-fresh bg-[#eef8f0]' : 'border-line hover:border-fresh'}`}><I className="size-7 shrink-0 text-fresh" strokeWidth={1.8} />{t}</button></li> })}</ul>
        <h2 className="mb-4 text-2xl">{topic || 'Frequently asked questions'}</h2>
        {list.length ? <div className="card divide-y divide-line">{list.map((f) => <details key={f.q} className="group px-5"><summary className="flex list-none items-center justify-between gap-4 py-4 text-base font-bold">{f.q}<ChevronDown className="size-5 shrink-0 text-fresh transition group-open:rotate-180" /></summary><p className="pb-5 text-[#404440]">{f.a}</p></details>)}</div> : <EmptyState icon={Search} title="No answers found" text="Try another word, or send us your question." action={<Button to="/about#contact">Contact us</Button>} />}
        <div className="hero-bg mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6 text-white"><div><h2 className="text-xl">Still need help?</h2><p className="text-white/85">Raise a complaint about an order, or write to us.</p></div><div className="flex flex-wrap gap-3"><Button to="/returns" variant="gold">Returns and complaints</Button><Button to="/about#contact" variant="light">Contact us</Button></div></div>
      </div>
    </>
  )
}
