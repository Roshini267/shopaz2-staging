import { Mail, MapPin, Phone } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { Logo } from '@/components/common/Logo'
import { ConfirmDialog } from '@/components/common/Modal'
import { useToast } from '@/context/ToastContext'
import { footerGroups } from '@/data/navigation'
import { enquiryService } from '@/services'
import { USE_MOCK } from '@/services/apiClient'
import { db } from '@/services/mockDb'
import { email as emailRule } from '@/utils/validate'

const social = {
  Facebook: 'M14 9h3V5.500h-3C11.500 5.500 10 7.200 10 9.500V11H7.500v3.500H10V22h3.500v-7.500h2.700l.6-3.500h-3.300V9.800c0-.5.2-.8.500-.8Z',
  Instagram: 'M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5Zm0 2a3 3 0 0 0-3 3v8a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3V8a3 3 0 0 0-3-3H8Zm4 2.500a4.500 4.500 0 1 1 0 9 4.500 4.500 0 0 1 0-9Zm0 2a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5ZM16.800 6a1.100 1.100 0 1 1 0 2.200 1.100 1.100 0 0 1 0-2.200Z',
  YouTube: 'M21.600 7.200a2.500 2.500 0 0 0-1.800-1.800C18.200 5 12 5 12 5s-6.200 0-7.800.4A2.500 2.500 0 0 0 2.400 7.200 26 26 0 0 0 2 12c0 1.600.1 3.200.4 4.800.2.900.9 1.600 1.800 1.800 1.600.4 7.800.4 7.800.4s6.200 0 7.800-.4c.900-.2 1.600-.9 1.800-1.800.3-1.600.4-3.200.4-4.800s-.1-3.200-.4-4.800ZM10 15V9l5.200 3L10 15Z',
}

function Newsletter() {
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  const toast = useToast()
  const send = async (e) => {
    e.preventDefault()
    const bad = emailRule(value)
    setError(bad)
    if (bad) return
    await enquiryService.create({ kind: 'Newsletter', email: value })
    setValue('')
    toast.success('You are on the list. Emails start once the mail service is connected.')
  }
  return (
    <form onSubmit={send} noValidate className="w-full max-w-md">
      <label htmlFor="news" className="font-bold">Fresh deals and farm news, once a week</label>
      <div className="mt-2.5 flex gap-2"><input id="news" type="email" value={value} onChange={(e) => setValue(e.target.value)} placeholder="Your email" aria-describedby={error ? 'news-error' : undefined} className="h-11 min-w-0 flex-1 rounded-xl bg-white px-4 text-ink" /><Button type="submit" variant="gold">Subscribe</Button></div>
      {error && <p id="news-error" className="mt-1.5 text-sm text-[#ffc2c2]">{error}</p>}
    </form>
  )
}

export function Footer() {
  const [reset, setReset] = useState(false)
  const toast = useToast()
  return (
    <footer className="mt-16 bg-forest text-white/90">
      <div className="wrap flex flex-wrap items-center justify-between gap-6 border-b border-white/12 py-9">
        <div><Logo className="h-14" /><p className="mt-3 max-w-md text-[15px] text-white/75">One marketplace for customers, farmers, small businesses, local sellers and service providers.</p></div>
        <Newsletter />
      </div>
      <div className="wrap grid grid-cols-2 gap-8 py-10 md:grid-cols-3 lg:grid-cols-5">
        {footerGroups.map((g) => <nav key={g.title} aria-label={g.title}><h3 className="mb-3 text-base text-gold">{g.title}</h3><ul className="space-y-1">{g.links.map(([l, to]) => <li key={l}><Link to={to} className="inline-block py-1 text-[15px] text-white/80 hover:text-white hover:underline">{l}</Link></li>)}</ul></nav>)}
        <div>
          <h3 className="mb-3 text-base text-gold">Get in touch</h3>
          <ul className="space-y-2.5 text-[15px] text-white/80"><li className="flex gap-2.5"><MapPin className="mt-1 size-4 shrink-0" />Kuppam, Andhra Pradesh</li><li className="flex gap-2.5"><Mail className="mt-1 size-4 shrink-0" />support@shopez.example</li><li className="flex gap-2.5"><Phone className="mt-1 size-4 shrink-0" />Phone line opens at launch</li></ul>
          <div className="mt-4 flex gap-2">{Object.entries(social).map(([n, d]) => <button key={n} onClick={() => toast.success(`Our ${n} page goes live at launch`)} aria-label={n} className="grid size-10 place-items-center rounded-full bg-white/10 hover:bg-gold hover:text-forest"><svg viewBox="0 0 24 24" className="size-5" fill="currentColor" fillRule="evenodd" aria-hidden><path d={d} /></svg></button>)}</div>
        </div>
      </div>
      <div className="border-t border-white/12"><div className="wrap flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-5 pb-24 text-sm text-white/70 lg:pb-5"><p>© {new Date().getFullYear()} ShopEZ.{USE_MOCK ? ' Demo build: no real payments or bookings.' : ' All rights reserved.'}</p><div className="flex flex-wrap gap-x-5 gap-y-1"><Link to="/privacy" className="py-1 hover:text-white">Privacy policy</Link><Link to="/terms" className="py-1 hover:text-white">Terms and conditions</Link>{USE_MOCK && <button onClick={() => setReset(true)} className="py-1 hover:text-white">Reset demo data</button>}</div></div></div>
      {USE_MOCK && <ConfirmDialog open={reset} onClose={() => setReset(false)} title="Reset demo data?" text="This clears your cart, orders, new listings and login in this browser, then brings back the original samples." confirm="Reset demo data" danger onConfirm={() => { db.reset(); window.location.assign('/') }} />}
    </footer>
  )
}
