import { CircleCheck, Clock3, Eye, Mail, MapPin, Target } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/common/Button'
import { PageHero } from '@/components/common/PageHero'
import { DemoNote, ErrorNote, SectionTitle } from '@/components/common/ui'
import { SelectField, TextArea, TextField } from '@/components/forms/Fields'
import { useAuth } from '@/context/AuthContext'
import { useForm } from '@/hooks/useForm'
import { usePageTitle } from '@/hooks/usePageTitle'
import { enquiryService } from '@/services'
import { email, required } from '@/utils/validate'

export default function AboutPage() {
  usePageTitle('About and contact')
  const { user } = useAuth()
  const [sent, setSent] = useState(false)
  const f = useForm({ name: user?.name ?? '', email: user?.email ?? '', topic: 'General question', message: '' }, { name: required('your name'), email, message: required('your message') })
  return (
    <>
      <PageHero eyebrow="About ShopA2Z" title="One marketplace," accent="for everyone in it." text="Customers, farmers, small businesses, local sellers and service providers, connected in one place." image="/assets/images/home/hero-farmer-mobile.webp" imageClass="object-[50%_8%]" />
      <div className="wrap space-y-12 py-10">
        <section className="grid gap-5 md:grid-cols-2">{[[Target, 'Our mission', 'To give farmers and small sellers a fair, direct way to reach buyers, and to give families one trusted place for daily needs.'], [Eye, 'Our vision', 'An all-in-one digital marketplace where a village farm and a city store stand on the same shelf.']].map(([I, t, d]) => <article key={t} className="rounded-2xl bg-ivory p-7"><I className="size-10 text-[#d9860a]" strokeWidth={1.7} /><h2 className="mt-3 text-2xl">{t}</h2><p className="mt-2 text-lg text-[#404440]">{d}</p></article>)}</section>
        <section id="contact" className="scroll-mt-40"><SectionTitle title="Contact Us" sub="Questions, ideas or feedback. We read everything." />
          <div className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
            {sent ? <div className="card p-10 text-center"><CircleCheck className="mx-auto size-16 text-fresh" /><h3 className="mt-3 text-2xl">Message received</h3><p className="mt-1 text-sub">Our team can see it in the admin area.</p><Button className="mt-5" variant="outline" onClick={() => { f.reset(); setSent(false) }}>Send another</Button></div> : <form noValidate onSubmit={f.submit(async (v) => { await enquiryService.create({ kind: 'Contact', subject: v.topic, ...v }); setSent(true) })} className="card grid gap-4 p-5 sm:grid-cols-2 sm:p-7"><TextField label="Your name" autoComplete="name" {...f.field('name')} /><TextField label="Email" type="email" autoComplete="email" {...f.field('email')} /><SelectField label="Topic" className="sm:col-span-2" options={['General question', 'Order help', 'Farmer support', 'Seller support', 'Partnership']} {...f.field('topic')} /><TextArea label="Message" className="sm:col-span-2" rows={5} {...f.field('message')} /><div className="sm:col-span-2"><ErrorNote>{f.formError}</ErrorNote></div><Button type="submit" size="lg" className="sm:col-span-2" busy={f.busy}>Send message</Button></form>}
            <aside className="space-y-4"><ul className="card space-y-4 p-6">{[[MapPin, 'Based in', 'Kuppam, Andhra Pradesh'], [Mail, 'Email', 'support@shopa2z.example'], [Clock3, 'Support hours', '9 AM to 7 PM, every day']].map(([I, l, v]) => <li key={l} className="flex gap-3"><I className="mt-0.5 size-5 shrink-0 text-fresh" /><span><span className="block text-sm text-sub">{l}</span><b>{v}</b></span></li>)}</ul><DemoNote>Placeholder contact details. Replace them before launch.</DemoNote></aside>
          </div>
        </section>
      </div>
    </>
  )
}
