import { LockKeyhole } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { PageHead } from '@/components/common/PageHero'
import { DemoNote, ErrorNote } from '@/components/common/ui'
import { Checkbox, SelectField, TextField } from '@/components/forms/Fields'
import { MiniItems, PriceLines } from '@/components/products/OrderSummary'
import { useAuth } from '@/context/AuthContext'
import { useShop } from '@/context/ShopContext'
import { useForm } from '@/hooks/useForm'
import { usePageTitle } from '@/hooks/usePageTitle'
import { orderService } from '@/services'
import { inr } from '@/utils/format'
import { chosen } from '@/utils/validate'
import { METHODS } from './CheckoutPage'

/** Only this published test number is accepted, so nobody types a real card into a demo. */
const TEST_CARD = { number: '4111 1111 1111 1111', expiry: '12/30', cvv: '123' }
const digits = (v) => v.replace(/\D/g, '')

export default function PaymentPage() {
  usePageTitle('Payment')
  const { user } = useAuth()
  const { checkout, setCheckout, clear } = useShop()
  const go = useNavigate()
  const [method, setMethod] = useState(checkout?.method ?? 'UPI')
  const [done, setDone] = useState(false)
  const [idempotencyKey] = useState(() => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `ord-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`))
  const card = method.includes('card')
  const rules = {
    UPI: { upi: (v) => (/^[\w.-]{2,}@[a-zA-Z]{2,}$/.test(v) ? '' : 'Enter a UPI ID like name@demo') },
    card: { number: (v) => (digits(v) === digits(TEST_CARD.number) ? '' : 'Only the demo card number works here. Do not enter a real card.'), expiry: (v) => (/^(0[1-9]|1[0-2])\/\d{2}$/.test(v) ? '' : 'Use MM/YY'), cvv: (v) => (/^\d{3}$/.test(v) ? '' : 'Enter 3 digits') },
    'Net banking': { bank: chosen('your bank') }, Wallet: {},
  }
  const f = useForm({ upi: user.prefs?.upi ?? '', number: '', expiry: '', cvv: '', bank: '', fail: false }, rules[card ? 'card' : method])
  if (done) return null
  if (!checkout) return <Navigate to="/checkout" replace />
  const { items, totals, address, coupon } = checkout

  const pay = async (v) => {
    await new Promise((r) => setTimeout(r, 900))
    if (v.fail) throw new Error('The demo payment was declined, as you asked. Untick the box to try again.')
    const lines = items.map((item) => ({
      id: item.id,
      productId: item.id,
      variantId: item.variantId ?? item.variants?.[0]?.id ?? item.variants?.[0]?._id,
      qty: item.qty,
    }))
    const orders = await orderService.place({ user, lines, address, deliveryOption: checkout.deliveryOption, couponId: coupon?.id, method, idempotencyKey })
    setDone(true)
    go('/order-success', { replace: true, state: { orders: orders.map((o) => o.id), total: totals.total } })
    if (checkout.fromCart) clear()
    setCheckout(null)
  }
  return (
    <div className="wrap py-8">
      <PageHead title="Payment" crumbs={[{ label: 'Cart', to: '/cart' }, { label: 'Checkout', to: '/checkout' }, { label: 'Payment' }]} />
      <DemoNote className="mb-6"><b>Demo payment.</b> A payment gateway is not connected, so nothing is charged. Do not enter real card, bank or UPI details.</DemoNote>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_390px]">
        <form onSubmit={f.submit(pay)} noValidate className="card grid overflow-hidden md:grid-cols-[230px_1fr]">
          <div className="no-bar flex gap-1 overflow-x-auto border-b border-line bg-ivory p-2 md:block md:border-r md:border-b-0" role="group" aria-label="Payment method">{METHODS.map(([m, I]) => <button key={m} type="button" aria-pressed={m === method} onClick={() => setMethod(m)} className={`flex min-h-12 shrink-0 items-center gap-3 rounded-xl px-4 font-bold md:w-full ${m === method ? 'bg-brand text-white' : 'hover:bg-white'}`}><I className={`size-5 ${m === method ? 'text-gold' : 'text-fresh'}`} />{m}</button>)}</div>
          <div className="space-y-4 p-5 sm:p-7">
            <h2 className="text-xl">Pay with {method === 'UPI' ? 'UPI' : method.toLowerCase()}</h2>
            {method === 'UPI' && <TextField label="UPI ID" hint="Any made-up ID works, like name@demo" autoComplete="off" {...f.field('upi')} />}
            {card && <><Button size="sm" variant="outline" onClick={() => f.setValues((v) => ({ ...v, ...TEST_CARD }))}>Fill in the demo card</Button><TextField label="Card number" inputMode="numeric" autoComplete="off" maxLength={19} placeholder={TEST_CARD.number} {...f.field('number')} /><div className="grid grid-cols-2 gap-4"><TextField label="Expiry" placeholder="MM/YY" maxLength={5} autoComplete="off" {...f.field('expiry')} /><TextField label="CVV" inputMode="numeric" maxLength={3} autoComplete="off" {...f.field('cvv')} /></div></>}
            {method === 'Net banking' && <SelectField label="Bank" placeholder="Choose a bank" options={['Demo National Bank', 'Demo Grameena Bank', 'Demo Co-operative Bank']} hint="Sample banks. You will not be sent to a bank website." {...f.field('bank')} />}
            {method === 'Wallet' && <p className="rounded-xl bg-ivory p-4">Your demo wallet has enough balance for this order.</p>}
            <Checkbox label="Show me what a failed payment looks like" {...f.field('fail')} />
            <ErrorNote>{f.formError}</ErrorNote>
            <Button type="submit" variant="gold" size="lg" full busy={f.busy} icon={LockKeyhole}>{f.busy ? 'Processing demo payment' : `Pay ${inr(totals.total)} (demo)`}</Button>
          </div>
        </form>
        <aside className="card p-5"><h2 className="mb-4 text-xl">Order summary</h2><MiniItems items={items} /><PriceLines totals={totals} coupon={coupon} /><div className="mt-5 border-t border-line pt-4 text-sm"><b>Delivering to {address.label}</b><p className="text-sub">{address.name}, {address.line}, {address.city} {address.pincode}</p></div></aside>
      </div>
    </div>
  )
}
