import { MapPin } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/common/Button'
import { Modal } from '@/components/common/Modal'
import { DemoNote } from '@/components/common/ui'
import { TextField } from '@/components/forms/Fields'
import { useShop } from '@/context/ShopContext'
import { useForm } from '@/hooks/useForm'
import { pincode, required } from '@/utils/validate'

const quick = [['Kuppam, AP', '517425'], ['Tirupati, AP', '517501'], ['Bengaluru, KA', '560001'], ['Chennai, TN', '600001'], ['Hyderabad, TS', '500001']]

export function LocationPicker({ children, className }) {
  const [open, setOpen] = useState(false)
  const { setPlace } = useShop()
  const form = useForm({ city: '', pincode: '' }, { city: required('your town or city'), pincode })
  const choose = (city, pin) => { setPlace({ city, pincode: pin }); setOpen(false); form.reset() }
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>{children}</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Where should we deliver?">
        <div className="flex flex-wrap gap-2">{quick.map(([c, p]) => <button key={c} onClick={() => choose(c, p)} className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line px-3.5 text-sm font-semibold hover:border-brand"><MapPin className="size-4 text-fresh" />{c}</button>)}</div>
        <form onSubmit={form.submit((v) => choose(v.city.trim(), v.pincode))} noValidate className="mt-5 grid gap-4 sm:grid-cols-2">
          <TextField label="Town or city" {...form.field('city')} /><TextField label="PIN code" inputMode="numeric" maxLength={6} {...form.field('pincode')} />
          <Button type="submit" className="sm:col-span-2">Deliver here</Button>
        </form>
        <DemoNote className="mt-4">Automatic location needs a maps service, which is not connected yet.</DemoNote>
      </Modal>
    </>
  )
}
