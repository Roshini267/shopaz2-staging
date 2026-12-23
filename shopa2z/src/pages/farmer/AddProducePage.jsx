import { CircleCheck, Lightbulb, ScanSearch } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/common/Button'
import { Async, DemoNote, ErrorNote } from '@/components/common/ui'
import { PhotoField, SelectField, TextField } from '@/components/forms/Fields'
import { DashHead } from '@/components/layout/DashboardLayout'
import { useAuth } from '@/context/AuthContext'
import { commodities } from '@/data/market'
import { useForm } from '@/hooks/useForm'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useQuery } from '@/hooks/useQuery'
import { marketService, productService, suggestPrice } from '@/services'
import { identifyCrop } from '@/services/cropService'
import { inr } from '@/utils/format'
import { positive, required } from '@/utils/validate'

const Step = ({ n, title, children }) => <section className="card p-5"><h2 className="mb-4 flex items-center gap-3 text-xl"><span className="num grid size-9 place-items-center rounded-full bg-gold text-lg">{n}</span>{title}</h2>{children}</section>
const blank = { photo: [], name: '', variety: '', quantity: '', unit: 'kg', grade: 'A', location: '', price: '' }

function PriceHelp({ crop, grade, onUse }) {
  const q = useQuery(() => marketService.price(crop.id, 'Kuppam', 7), [crop.id])
  return <Async query={q} rows={1}>{(m) => { const s = suggestPrice(m.modal, grade); return <div className="rounded-xl bg-[#eef8f0] p-4"><p className="flex items-center gap-2 font-bold text-leaf"><Lightbulb className="size-5" />Suggested price: {inr(s)} per kg</p><p className="mt-1 text-sm">Sample {crop.name.toLowerCase()} price at Kuppam market is {inr(m.min)} to {inr(m.max)}. Selling direct can bring a little more.</p><Button size="sm" variant="green" className="mt-3" onClick={() => onUse(s)}>Use {inr(s)}</Button></div> }}</Async>
}

export default function AddProducePage() {
  usePageTitle('Add produce')
  const { user } = useAuth()
  const [found, setFound] = useState(null)
  const [scanning, setScanning] = useState(false)
  const [done, setDone] = useState(null)
  const f = useForm({ ...blank, location: [user.village, user.district].filter(Boolean).join(', ') }, { photo: (v) => (v.length ? '' : 'Add a photo of your produce'), name: required('the name'), quantity: positive('a quantity'), price: positive('a price'), location: required('your location') })
  const crop = commodities.find((c) => f.values.name.toLowerCase().includes(c.name.toLowerCase()) || (f.values.name.length > 3 && c.name.toLowerCase().includes(f.values.name.toLowerCase().replace(/(es|s)$/, ''))))
  const onPhoto = async (photo) => {
    f.set('photo', photo); setFound(null)
    if (!photo.length) return
    setScanning(true)
    try { setFound(await identifyCrop(photo[0])) } catch { setFound([]) }
    setScanning(false)
  }
  const publish = async (v) => {
    const price = Math.round(+v.price)
    const p = await productService.create({ kind: 'produce', name: v.name.trim(), sub: v.variety || 'Farm Fresh', category: 'fresh', brand: 'Farm Direct', price, mrp: price, stock: Math.floor(+v.quantity), unit: v.unit, variety: v.variety || 'Local', grade: v.grade, location: v.location, image: v.photo[0], images: v.photo, sellerId: user.id, sellerName: user.name, status: 'Live', isNew: true, harvestedAt: new Date().toISOString(), description: `${v.name.trim()} grown at ${v.location} and sold directly by ${user.name}.`, specs: { Variety: v.variety || 'Local', Grade: v.grade, Origin: v.location }, warranty: 'Report quality issues within 24 hours for a refund' })
    setDone(p); window.scrollTo(0, 0)
  }
  if (done) return <div className="card mx-auto max-w-lg p-8 text-center"><CircleCheck className="mx-auto size-20 text-fresh" /><h1 className="mt-3 text-[28px]">{done.name} is on sale</h1><p className="mt-1 text-sub">{done.stock} {done.unit} at {inr(done.price)} per {done.unit}</p><img src={done.image} alt={done.name} className="mx-auto mt-5 max-h-56 rounded-xl object-contain" /><div className="mt-6 grid gap-3"><Button size="lg" variant="green" onClick={() => { setDone(null); setFound(null); f.reset() }}>Add another</Button><Button to={`/produce/${done.id}`} variant="outline">See how buyers see it</Button><Button to="/farmer/listings" variant="ghost">Go to my produce</Button></div></div>
  return (
    <div className="mx-auto max-w-2xl">
      <DashHead title="Add produce" text="Four small steps. A photo and a price are enough to start." />
      <form noValidate onSubmit={f.submit(publish)} className="space-y-5">
        <Step n={1} title="Take a photo"><PhotoField big max={1} {...f.field('photo')} onChange={onPhoto} />
          {scanning && <p className="mt-4 flex items-center gap-2 font-semibold" role="status"><ScanSearch className="size-5 animate-pulse text-fresh" />Looking at your photo</p>}
          {found && <div className="mt-4"><p className="mb-2 font-bold">{found.length ? 'Is it one of these?' : 'We could not guess this one. Type the name below.'}</p><div className="flex flex-wrap gap-2">{found.map((c) => <button key={c.id} type="button" onClick={() => f.set('name', c.name)} aria-pressed={f.values.name === c.name} className={`flex min-h-14 items-center gap-2.5 rounded-xl border-2 px-4 text-lg font-bold ${f.values.name === c.name ? 'border-fresh bg-[#eef8f0]' : 'border-line hover:border-fresh'}`}><img src={c.image} alt="" className="size-9 object-contain" />{c.name}</button>)}</div><DemoNote className="mt-3">Crop identification demo. It guesses from the main colour in your photo, not real AI, so please check the name.</DemoNote></div>}
        </Step>
        <Step n={2} title="What is it?"><div className="grid gap-4 sm:grid-cols-2"><TextField label="Product name" placeholder="Tomato" {...f.field('name')} /><TextField label="Variety" optional placeholder="Sahoo" {...f.field('variety')} /></div></Step>
        <Step n={3} title="How much do you have?"><div className="grid grid-cols-[1fr_130px] gap-4"><TextField label="Quantity" type="number" inputMode="numeric" min="1" {...f.field('quantity')} /><SelectField label="Unit" options={['kg', 'dozen', 'piece', 'bunch']} {...f.field('unit')} /></div>
          <p className="mt-4 mb-2 text-sm font-bold">Quality</p><div className="grid grid-cols-3 gap-2" role="group" aria-label="Quality grade">{[['A', 'Best'], ['B', 'Good'], ['C', 'Fair']].map(([g, t]) => <button key={g} type="button" aria-pressed={f.values.grade === g} onClick={() => f.set('grade', g)} className={`min-h-16 rounded-xl border-2 font-bold ${f.values.grade === g ? 'border-fresh bg-[#eef8f0]' : 'border-line hover:border-fresh'}`}><span className="block text-xl">{g}</span><span className="text-sm">{t}</span></button>)}</div>
          <TextField label="Location" className="mt-4" {...f.field('location')} />
        </Step>
        <Step n={4} title="Set your price"><TextField label={`Price per ${f.values.unit}`} prefix="₹" type="number" inputMode="numeric" min="1" {...f.field('price')} /><div className="mt-4">{crop && f.values.unit === 'kg' ? <PriceHelp crop={crop} grade={f.values.grade} onUse={(s) => f.set('price', String(s))} /> : <p className="text-sm text-sub">Suggestions show for common crops sold by the kg.</p>}</div></Step>
        <ErrorNote>{f.formError}</ErrorNote>
        <Button type="submit" size="lg" variant="green" full busy={f.busy} className="!min-h-16 !text-xl">Publish listing</Button>
      </form>
    </div>
  )
}
