import { Search, TrendingDown, TrendingUp } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChartCard, LineChart } from '@/components/charts/Charts'
import { Button } from '@/components/common/Button'
import { PageHero } from '@/components/common/PageHero'
import { Async, DemoNote, EmptyState, Tabs } from '@/components/common/ui'
import { SelectField } from '@/components/forms/Fields'
import { useAuth } from '@/context/AuthContext'
import { commodities, markets } from '@/data/market'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useQuery } from '@/hooks/useQuery'
import { marketService, suggestPrice } from '@/services'
import { inr } from '@/utils/format'

const perKg = (n) => `₹${Number(n).toFixed(Number.isInteger(n) ? 0 : 1)}`

export default function MarketPricesPage() {
  usePageTitle('Market prices')
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const [term, setTerm] = useState('')
  const [market, setMarket] = useState('Kuppam')
  const [days, setDays] = useState(30)
  const [grade, setGrade] = useState('A')
  const crop = commodities.find((c) => c.id === params.get('crop')) ?? commodities[0]
  const price = useQuery(() => marketService.price(crop.id, market, days), [crop.id, market, days])
  const compare = useQuery(() => marketService.compare(crop.id), [crop.id])
  const shown = commodities.filter((c) => c.name.toLowerCase().includes(term.trim().toLowerCase()))
  return (
    <>
      <PageHero eyebrow="Market price intelligence" title="Know the price" accent="before you sell." text="Compare markets and get a suggested selling price." />
      <div className="wrap py-8">
        <DemoNote className="mb-6"><b>Sample data.</b> These are not live mandi rates. The page is ready for AGMARKNET and e-NAM feeds once a backend is connected.</DemoNote>
        <div className="grid items-start gap-6 lg:grid-cols-[270px_minmax(0,1fr)]">
          <aside className="card p-4 lg:sticky lg:top-[142px]">
            <label className="relative block"><span className="sr-only">Search a commodity</span><Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-sub" /><input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search a crop" className="field !pl-10" /></label>
            <ul className="no-bar mt-3 flex gap-2 overflow-x-auto lg:block lg:max-h-[440px] lg:space-y-1 lg:overflow-y-auto">{shown.map((c) => <li key={c.id} className="shrink-0"><button onClick={() => setParams({ crop: c.id }, { preventScrollReset: true })} aria-pressed={c.id === crop.id} className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left font-semibold ${c.id === crop.id ? 'bg-brand text-white' : 'hover:bg-ivory'}`}><img src={c.image} alt="" className="size-8 rounded-md bg-white object-contain p-0.5" />{c.name}</button></li>)}</ul>
            {!shown.length && <p className="py-5 text-center text-sm text-sub">No crop found</p>}
          </aside>
          <div className="min-w-0 space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-4"><h2 className="text-[28px]">{crop.name}</h2><div className="flex flex-wrap items-end gap-3"><SelectField id="market" label="Market" options={markets} value={market} onChange={(e) => setMarket(e.target.value)} /><Tabs label="Period" value={days} onChange={setDays} tabs={[[7, '7 days'], [30, '30 days'], [90, '90 days']].map(([id, label]) => ({ id, label }))} /></div></div>
            <Async query={price}>
              {(m) => {
                const data = m.history.map((h) => ({ label: new Date(h.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), price: h.price }))
                const s = suggestPrice(m.modal, grade)
                return (
                  <>
                    <div className="grid grid-cols-3 gap-3 sm:gap-4">{[['Minimum', m.min], ['Modal price', m.modal], ['Maximum', m.max]].map(([l, v]) => <div key={l} className={`card p-4 sm:p-5 ${l === 'Modal price' ? '!border-gold !bg-[#fffaf0]' : ''}`}><p className="text-sm text-sub">{l}</p><p className="num text-2xl font-extrabold sm:text-3xl">{perKg(v)}</p><p className="text-xs text-sub">per kg</p></div>)}</div>
                    <p className={`flex items-center gap-2 font-bold ${m.change >= 0 ? 'text-leaf' : 'text-deal'}`}>{m.change >= 0 ? <TrendingUp className="size-5" /> : <TrendingDown className="size-5" />}{m.change >= 0 ? 'Up' : 'Down'} {Math.abs(m.change)}% in 7 days</p>
                    <ChartCard title={`${crop.name} price at ${market}`} sub="Modal price in ₹ per kg, sample data. The axis does not start at zero." data={data} series={[{ key: 'price', label: 'Modal price' }]} format={perKg}><LineChart data={data} series={[{ key: 'price', label: 'per kg' }]} format={perKg} fromZero={false} label={`${crop.name} price over ${days} days`} /></ChartCard>
                    <section className="hero-bg grid items-center gap-5 rounded-2xl p-6 text-white sm:grid-cols-[1fr_auto]"><div><p className="text-white/85">Suggested selling price, grade {grade}</p><p className="num text-[40px] leading-tight font-extrabold text-gold">{inr(s)} <span className="text-lg text-white">per kg</span></p><div className="mt-3 flex gap-2" role="group" aria-label="Quality grade">{['A', 'B', 'C'].map((g) => <button key={g} aria-pressed={g === grade} onClick={() => setGrade(g)} className={`size-10 rounded-lg font-extrabold ${g === grade ? 'bg-gold text-forest' : 'bg-white/12 hover:bg-white/20'}`}>{g}</button>)}</div></div><Button variant="gold" size="lg" to={user?.role === 'farmer' ? '/farmer/add-produce' : '/farmer/register'}>{user?.role === 'farmer' ? 'Sell at this price' : 'Join as Farmer'}</Button></section>
                  </>
                )
              }}
            </Async>
            <section className="card p-5"><h3 className="mb-3 text-[17px]">Compare markets</h3>
              <Async query={compare}>{(rows) => { const best = Math.max(...rows.map((r) => r.modal)); return <div className="overflow-x-auto"><table className="num w-full text-[15px]"><thead><tr className="border-b border-line text-left text-sm text-sub"><th className="py-2 font-semibold">Market</th><th className="py-2 text-right font-semibold">Min</th><th className="py-2 text-right font-semibold">Modal</th><th className="py-2 text-right font-semibold">Max</th></tr></thead><tbody className="divide-y divide-line">{rows.map((r) => <tr key={r.market}><td className="py-3 font-semibold">{r.market}{r.modal === best && <span className="ml-2 rounded-full bg-[#e2f3e7] px-2.5 py-0.5 text-xs font-bold text-[#0d5a2a]">Highest</span>}</td><td className="py-3 text-right">{perKg(r.min)}</td><td className="py-3 text-right font-extrabold">{perKg(r.modal)}</td><td className="py-3 text-right">{perKg(r.max)}</td></tr>)}</tbody></table></div> }}</Async>
            </section>
          </div>
        </div>
        {!crop && <EmptyState title="Choose a crop" />}
      </div>
    </>
  )
}
