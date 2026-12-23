import { useState } from 'react'
import { Button } from '@/components/common/Button'
import { PageHead } from '@/components/common/PageHero'
import { DemoNote, EmptyState, ErrorNote } from '@/components/common/ui'
import { STATES } from '@/components/forms/AddressForm'
import { ChipPicker, FileField, SelectField, TextField } from '@/components/forms/Fields'
import { ApplicationSent, PartnerAccountFields, usePartnerAccount } from '@/components/forms/PartnerAccount'
import { useForm } from '@/hooks/useForm'
import { usePageTitle } from '@/hooks/usePageTitle'
import { partnerService } from '@/services'
import { chosen, phone, positive, required } from '@/utils/validate'

const Part = ({ n, title, children }) => <fieldset className="card p-5 sm:p-6"><legend className="float-left mb-4 flex w-full items-center gap-3 text-xl font-extrabold"><span className="num grid size-8 place-items-center rounded-full bg-gold text-base">{n}</span>{title}</legend><div className="clear-both grid gap-4 sm:grid-cols-2">{children}</div></fieldset>

export default function FarmerRegisterPage() {
  usePageTitle('Farmer registration')
  const account = usePartnerAccount()
  const [sent, setSent] = useState(null)
  const f = useForm({ name: account.user?.name ?? '', phone: account.user?.phone ?? '', location: '', village: '', district: '', state: 'Andhra Pradesh', size: '', irrigation: 'Borewell', method: 'Conventional', produce: [], document: '', ...account.initial }, { name: required('your full name'), phone, location: required('a landmark or address'), village: required('your village'), district: required('your district'), size: positive('your farm size'), produce: chosen('at least one type of produce'), ...account.rules })
  if (account.user?.role === 'farmer' && !sent) return <div className="wrap py-14"><EmptyState heading="h1" title="You are already a ShopA2Z farmer" text="Add your next harvest from your dashboard." action={<Button to="/farmer/add-produce">Add produce</Button>} /></div>
  if (sent) return <div className="wrap py-12"><ApplicationSent app={sent} what="farmer" /></div>
  const send = async (v) => {
    const u = await account.ensure(v)
    setSent(await partnerService.apply({ type: 'farmer', userId: u.id, name: v.name, phone: v.phone, email: u.email, district: v.district, state: v.state, document: v.document, details: { Village: v.village, Location: v.location, 'Farm size': `${v.size} acres`, Irrigation: v.irrigation, 'Farming method': v.method, Produce: v.produce.join(', ') } }))
    window.scrollTo(0, 0)
  }
  return (
    <div className="wrap max-w-4xl py-8">
      <PageHead title="Join as a Farmer" text="Fill in what you know. You can change it later." crumbs={[{ label: 'Farmer Marketplace', to: '/farmers' }, { label: 'Registration' }]} />
      <form noValidate onSubmit={f.submit(send)} className="space-y-5">
        <Part n={1} title="About you"><TextField label="Full name" autoComplete="name" {...f.field('name')} /><TextField label="Mobile number" inputMode="numeric" maxLength={10} {...f.field('phone')} /><PartnerAccountFields f={f} /></Part>
        <Part n={2} title="Where is your farm?"><TextField label="Location" hint="Landmark, road or survey number" className="sm:col-span-2" {...f.field('location')} /><TextField label="Village" {...f.field('village')} /><TextField label="District" {...f.field('district')} /><SelectField label="State" options={STATES} {...f.field('state')} /></Part>
        <Part n={3} title="Your farm"><TextField label="Farm size (acres)" type="number" min="0" step="0.1" {...f.field('size')} /><SelectField label="Water source" options={['Borewell', 'Canal', 'Rain-fed', 'Tank or pond', 'Drip system']} {...f.field('irrigation')} /><SelectField label="Farming method" options={['Conventional', 'Natural', 'Certified organic']} {...f.field('method')} /><div className="sm:col-span-2"><ChipPicker label="What do you grow?" options={['Vegetables', 'Fruits', 'Leafy greens', 'Grains', 'Pulses', 'Spices', 'Flowers', 'Dairy']} {...f.field('produce')} /></div></Part>
        <Part n={4} title="Verification"><div className="space-y-3 sm:col-span-2"><FileField label="Land record or ID" hint="Adding a document can speed up approval." {...f.field('document')} /><DemoNote>Demo only: the file name is saved, but the file itself stays on your device. Do not use a real ID.</DemoNote></div></Part>
        <ErrorNote>{f.formError}</ErrorNote><Button type="submit" size="lg" variant="green" full busy={f.busy}>Send application</Button>
      </form>
    </div>
  )
}
