import { ArrowLeftRight, Bus, Plane, Search, TrainFront } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { cities } from '@/data/places'
import { useForm } from '@/hooks/useForm'
import { inputDate } from '@/utils/format'
import { SelectField, TextField } from './Fields'

export const MODES = { bus: ['Bus', Bus], train: ['Train', TrainFront], flight: ['Flight', Plane] }

export function TransportSearch({ initial = {}, wide }) {
  const go = useNavigate()
  const f = useForm({ mode: 'bus', from: 'Kuppam', to: 'Bengaluru', date: inputDate(1), pax: '1', ...initial }, { to: (v, all) => (v === all.from ? 'Choose a different city' : ''), date: (v) => (v >= inputDate() ? '' : 'Choose today or a later date') })
  const { mode, from, to } = f.values
  return (
    <form noValidate onSubmit={f.submit(async (v) => go(`/travel/transport?${new URLSearchParams(v)}`))} className="rounded-2xl bg-white p-5 text-ink shadow-lift">
      <div className="mb-4 grid grid-cols-3 gap-2" role="group" aria-label="Type of transport">{Object.entries(MODES).map(([id, [label, I]]) => <button key={id} type="button" aria-pressed={mode === id} onClick={() => f.set('mode', id)} className={`flex min-h-12 items-center justify-center gap-2 rounded-xl font-bold ${mode === id ? 'bg-brand text-white' : 'bg-ivory hover:bg-[#e2f3e7]'}`}><I className={`size-5 ${mode === id ? 'text-gold' : 'text-fresh'}`} />{label}</button>)}</div>
      <div className={`grid gap-3 ${wide ? 'sm:grid-cols-2 lg:grid-cols-[1fr_auto_1fr_1fr_110px_auto] lg:items-start' : 'grid-cols-2'}`}>
        <SelectField label="From" options={cities} {...f.field('from')} />
        <button type="button" onClick={() => f.setValues((v) => ({ ...v, from: to, to: from }))} aria-label="Swap cities" className={`mt-[26px] size-11 place-items-center rounded-full border border-line text-fresh hover:border-brand ${wide ? 'hidden lg:grid' : 'hidden'}`}><ArrowLeftRight className="size-4" /></button>
        <SelectField label="To" options={cities} {...f.field('to')} /><TextField label="Travel date" type="date" min={inputDate()} {...f.field('date')} /><SelectField label="Passengers" options={['1', '2', '3', '4', '5', '6']} {...f.field('pax')} />
        <Button type="submit" variant="gold" icon={Search} className={wide ? 'lg:mt-[26px]' : 'col-span-2'}>Search</Button>
      </div>
    </form>
  )
}
