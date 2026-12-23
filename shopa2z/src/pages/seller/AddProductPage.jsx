import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { DemoNote, ErrorNote, Price } from '@/components/common/ui'
import { PhotoField, SelectField, TextArea, TextField } from '@/components/forms/Fields'
import { DashHead } from '@/components/layout/DashboardLayout'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { shopCategories } from '@/data/categories'
import { useForm } from '@/hooks/useForm'
import { usePageTitle } from '@/hooks/usePageTitle'
import { productService } from '@/services'
import { chosen, positive, required, wholeNumber } from '@/utils/validate'

export default function AddProductPage() {
  usePageTitle('Add product')
  const { user } = useAuth()
  const toast = useToast()
  const go = useNavigate()
  const [specs, setSpecs] = useState([['', '']])
  const f = useForm({ name: '', category: '', brand: '', images: [], description: '', mrp: '', discount: '0', stock: '', warranty: 'Seller replacement within 7 days if damaged or defective' }, { name: required('a product name'), category: chosen('a category'), brand: required('a brand'), images: (v) => (v.length ? '' : 'Add at least one photo'), description: (v) => (v.trim().length >= 20 ? '' : 'Write at least 20 characters'), mrp: positive('a price'), discount: (v) => (+v >= 0 && +v <= 90 ? '' : 'Use a discount from 0 to 90'), stock: wholeNumber('the stock') })
  const { mrp, discount } = f.values
  const price = Math.max(1, Math.round(+mrp * (1 - (+discount || 0) / 100)))
  const save = async (v) => {
    await productService.create({ kind: 'product', name: v.name.trim(), category: v.category, brand: v.brand.trim(), price, mrp: Math.round(+v.mrp), stock: +v.stock, image: v.images[0], images: v.images, unit: 'piece', description: v.description.trim(), specs: Object.fromEntries(specs.filter(([a, b]) => a.trim() && b.trim())), warranty: v.warranty, sellerId: user.id, sellerName: user.business ?? user.name, status: 'Pending' })
    toast.success('Product sent for approval'); go('/seller/inventory')
  }
  return (
    <>
      <DashHead title="Add product" text="An admin checks new products before customers see them." />
      <form noValidate onSubmit={f.submit(save)} className="grid items-start gap-5 xl:grid-cols-[1fr_300px]">
        <div className="space-y-5">
          <section className="card grid gap-4 p-5 sm:grid-cols-2 sm:p-6"><h2 className="text-xl sm:col-span-2">Product details</h2><TextField label="Product name" className="sm:col-span-2" maxLength={80} {...f.field('name')} /><SelectField label="Category" placeholder="Choose a category" options={shopCategories} {...f.field('category')} /><TextField label="Brand" {...f.field('brand')} /><TextArea label="Description" className="sm:col-span-2" {...f.field('description')} /></section>
          <section className="card p-5 sm:p-6"><h2 className="mb-4 text-xl">Photos</h2><PhotoField hint="The first photo is the cover. Up to 4." {...f.field('images')} /></section>
          <section className="card grid gap-4 p-5 sm:grid-cols-3 sm:p-6"><h2 className="text-xl sm:col-span-3">Price and stock</h2><TextField label="Original price" prefix="₹" type="number" min="1" {...f.field('mrp')} /><TextField label="Discount (%)" type="number" min="0" max="90" {...f.field('discount')} /><TextField label="Stock" type="number" min="0" {...f.field('stock')} /></section>
          <section className="card p-5 sm:p-6"><h2 className="mb-4 text-xl">Specifications</h2><div className="space-y-3">{specs.map(([k, v], i) => <div key={i} className="flex gap-2"><input aria-label={`Specification ${i + 1} name`} placeholder="Colour" value={k} onChange={(e) => setSpecs(specs.map((s, x) => (x === i ? [e.target.value, s[1]] : s)))} className="field" /><input aria-label={`Specification ${i + 1} value`} placeholder="Black" value={v} onChange={(e) => setSpecs(specs.map((s, x) => (x === i ? [s[0], e.target.value] : s)))} className="field" /><button type="button" onClick={() => setSpecs(specs.length > 1 ? specs.filter((_, x) => x !== i) : [['', '']])} aria-label={`Remove specification ${i + 1}`} className="rounded-lg px-2 text-sub hover:text-ink"><Trash2 className="size-5" /></button></div>)}</div><Button size="sm" variant="ghost" icon={Plus} className="mt-3" onClick={() => setSpecs([...specs, ['', '']])}>Add a specification</Button><TextField label="Warranty" className="mt-4" {...f.field('warranty')} /></section>
          <ErrorNote>{f.formError}</ErrorNote>
        </div>
        <aside className="space-y-4 xl:sticky xl:top-[142px]"><div className="card p-5"><p className="mb-3 text-sm font-bold text-sub">Preview</p><div className="grid aspect-square place-items-center rounded-xl bg-ivory">{f.values.images[0] ? <img src={f.values.images[0]} alt="" className="max-h-full max-w-full object-contain" /> : <span className="text-sm text-sub">Your photo</span>}</div><p className="mt-3 font-bold">{f.values.name || 'Product name'}</p>{+mrp > 0 ? <Price price={price} mrp={+mrp} /> : <p className="text-sub">Price</p>}<p className="mt-2 text-sm text-sub">Sold by {user.business ?? user.name}</p></div><Button type="submit" size="lg" full busy={f.busy}>Send for approval</Button><DemoNote>Demo photos are saved small, in this browser.</DemoNote></aside>
      </form>
    </>
  )
}
