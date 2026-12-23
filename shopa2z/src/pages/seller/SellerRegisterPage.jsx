import { BadgeIndianRupee, ChartLine, Truck } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/common/Button'
import { PageHero } from '@/components/common/PageHero'
import { DemoNote, EmptyState, ErrorNote } from '@/components/common/ui'
import { STATES } from '@/components/forms/AddressForm'
import { FileField, SelectField, TextField } from '@/components/forms/Fields'
import { ApplicationSent, PartnerAccountFields, usePartnerAccount } from '@/components/forms/PartnerAccount'
import { shopCategories } from '@/data/categories'
import { useForm } from '@/hooks/useForm'
import { usePageTitle } from '@/hooks/usePageTitle'
import { partnerService } from '@/services'
import { chosen, phone, pincode, required } from '@/utils/validate'

const Part = ({ title, children }) => <fieldset className="card p-5 sm:p-6"><legend className="float-left mb-4 w-full text-xl font-extrabold">{title}</legend><div className="clear-both grid gap-4 sm:grid-cols-2">{children}</div></fieldset>
export default function SellerRegisterPage() {
  usePageTitle('Seller registration')
  const account = usePartnerAccount()
  const [sent, setSent] = useState(null)
  const f = useForm({ business: '', category: '', kind: 'Proprietorship', name: account.user?.name ?? '', phone: account.user?.phone ?? '', line: '', city: '', state: 'Andhra Pradesh', pincode: '', gstin: '', document: '', ...account.initial }, { business: required('your business name'), category: chosen('a main category'), name: required("the owner's name"), phone, line: required('the street address'), city: required('town or city'), pincode, gstin: (v) => (!v || /^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/i.test(v) ? '' : 'A GSTIN has 15 characters. Leave it empty if you do not have one.'), ...account.rules })
  if (account.user?.role === 'seller' && !sent) return <div className="wrap py-14"><EmptyState heading="h1" title="You are already a ShopA2Z seller" action={<Button to="/seller/dashboard">Go to my dashboard</Button>} /></div>
  const send = async (v) => {
    const u = await account.ensure(v)
    setSent(await partnerService.apply({ type: 'seller', userId: u.id, name: v.name, business: v.business, phone: v.phone, email: u.email, district: v.city, state: v.state, document: v.document, details: { Business: v.business, Type: v.kind, Category: shopCategories.find((c) => c.id === v.category)?.name, Address: `${v.line}, ${v.city} ${v.pincode}`, GSTIN: v.gstin || 'Not provided' } }))
    window.scrollTo(0, 0)
  }
  return (
    <>
      <PageHero eyebrow="Sell on ShopA2Z" title="Your shop," accent="open to all of India." text="List your products, manage stock and follow sales from one dashboard." art="/assets/images/home/promo-stores.webp" />
      <div className="wrap max-w-4xl py-9">
        {sent ? <ApplicationSent app={sent} what="seller" /> : (
          <><ul className="mb-7 grid gap-3 sm:grid-cols-3">{[[BadgeIndianRupee, 'Fee of 5% per sale (demo)'], [Truck, 'Delivery handled for you'], [ChartLine, 'Clear sales reports']].map(([I, t]) => <li key={t} className="flex items-center gap-3 rounded-xl bg-ivory p-4 font-bold"><I className="size-6 text-fresh" />{t}</li>)}</ul>
            <form noValidate onSubmit={f.submit(send)} className="space-y-5">
              <Part title="Your business"><TextField label="Business name" {...f.field('business')} /><SelectField label="Main category" placeholder="Choose a category" options={shopCategories} {...f.field('category')} /><SelectField label="Business type" options={['Proprietorship', 'Partnership', 'Private limited', 'Self-help group', 'Home business']} {...f.field('kind')} /></Part>
              <Part title="Owner and contact"><TextField label="Owner's full name" autoComplete="name" {...f.field('name')} /><TextField label="Mobile number" inputMode="numeric" maxLength={10} {...f.field('phone')} /><PartnerAccountFields f={f} /></Part>
              <Part title="Business address"><TextField label="Shop number and street" className="sm:col-span-2" {...f.field('line')} /><TextField label="Town or city" {...f.field('city')} /><TextField label="PIN code" inputMode="numeric" maxLength={6} {...f.field('pincode')} /><SelectField label="State" options={STATES} {...f.field('state')} /></Part>
              <Part title="Verification"><TextField label="GSTIN" optional maxLength={15} {...f.field('gstin')} /><FileField label="Shop licence or registration" {...f.field('document')} /><DemoNote className="sm:col-span-2">Demo only: the file name is saved, but the file stays on your device.</DemoNote></Part>
              <ErrorNote>{f.formError}</ErrorNote><Button type="submit" size="lg" full busy={f.busy}>Send application</Button>
            </form></>
        )}
      </div>
    </>
  )
}
