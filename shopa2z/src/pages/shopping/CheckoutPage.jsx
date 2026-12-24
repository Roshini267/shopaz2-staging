import { ArrowRight, Building2, CreditCard, MapPin, Plus, ShoppingCart, Smartphone, Wallet } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { Modal } from '@/components/common/Modal'
import { PageHead } from '@/components/common/PageHero'
import { DemoNote, EmptyState, ErrorNote, Skeleton } from '@/components/common/ui'
import { AddressForm } from '@/components/forms/AddressForm'
import { CouponBox, useCoupon } from '@/components/products/CouponBox'
import { MiniItems, PriceLines } from '@/components/products/OrderSummary'
import { useAuth } from '@/context/AuthContext'
import { useShop } from '@/context/ShopContext'
import { usePageTitle } from '@/hooks/usePageTitle'
import { DELIVERY_OPTIONS, calcTotals } from '@/utils/pricing'

export const METHODS = [['UPI', Smartphone, 'Any UPI app'], ['Debit card', CreditCard, 'Visa, Mastercard, RuPay'], ['Credit card', CreditCard, 'Visa, Mastercard, RuPay'], ['Net banking', Building2, 'All major banks'], ['Wallet', Wallet, 'ShopEZ demo wallet']]
const Step = ({ n, title, children, action }) => <section className="card p-5 sm:p-6"><div className="mb-4 flex items-center gap-3"><span className="num grid size-8 place-items-center rounded-full bg-gold font-extrabold">{n}</span><h2 className="flex-1 text-xl">{title}</h2>{action}</div>{children}</section>
const Option = ({ checked, onChange, name, children }) => <label className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 p-4 transition ${checked ? 'border-fresh bg-[#f2f9f3]' : 'border-line hover:border-[#a9c9b5]'}`}><input type="radio" name={name} checked={checked} onChange={onChange} className="mt-1 size-[17px] accent-brand" /><span className="min-w-0 flex-1">{children}</span></label>

export default function CheckoutPage() {
  usePageTitle('Checkout')
  const { user, updateProfile } = useAuth()
  const { items: cartItems, products, loading, cartLoading, cartError, syncCart, setCheckout, setPlace } = useShop()
  const [params] = useSearchParams()
  const go = useNavigate()
  const buy = products.find((p) => p.id === params.get('buy') && p.status === 'Live')
  const items = params.get('buy') ? (buy ? [{ ...buy, qty: Math.min(Math.max(1, Math.floor(+params.get('qty')) || 1), Math.max(1, buy.stock)) }] : []) : cartItems
  const { coupons, coupon, loading: couponLoading, error: couponError } = useCoupon(items)
  const addresses = user.addresses ?? []
  const [addressId, setAddressId] = useState(() => (addresses.find((a) => a.isDefault) ?? addresses[0])?.id)
  const [option, setOption] = useState('Standard')
  const [method, setMethod] = useState('UPI')
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState('')
  const totals = calcTotals(items, coupon, option)
  const blocked = items.some((i) => i.stock < i.qty || i.status !== 'Live')
  if (loading || (cartLoading && !items.length)) return <div className="wrap py-10"><Skeleton /></div>
  if (!items.length) return <div className="wrap py-10"><EmptyState heading="h1" icon={ShoppingCart} title="Nothing to check out" text="Add items to your cart first." action={<Button to="/shop">Start shopping</Button>} /></div>

  const saveAddress = async (a) => { await updateProfile({ addresses: [...addresses, { ...a, isDefault: !addresses.length }] }); setAddressId(a.id); setAdding(false); setError('') }
  const next = () => {
    const address = addresses.find((a) => a.id === addressId)
    if (!address) return setError('Add a delivery address to continue')
    setPlace({ city: address.city, pincode: address.pincode })
    setCheckout({ items, address, deliveryOption: option, method, coupon, totals, fromCart: !params.get('buy') })
    go('/payment')
  }
  return (
    <div className="wrap py-8">
      <PageHead title="Checkout" crumbs={[{ label: 'Cart', to: '/cart' }, { label: 'Checkout' }]} />
      {cartError && <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#f5c2c7] bg-[#fdeeee] px-4 py-3 text-sm font-medium text-[#7d0d15]" role="alert"><span>{cartError}</span><Button size="sm" variant="outline" onClick={syncCart}>Retry sync</Button></div>}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_390px]">
        <div className="space-y-5">
          <Step n={1} title="Delivery address" action={<Button size="sm" variant="outline" icon={Plus} onClick={() => setAdding(true)}>Add new</Button>}>
            {addresses.length ? <div className="grid gap-3 sm:grid-cols-2">{addresses.map((a) => <Option key={a.id} name="address" checked={a.id === addressId} onChange={() => setAddressId(a.id)}><b>{a.label}</b><span className="mt-1 block text-sm">{a.name}, {a.phone}<br />{a.line}, {a.city}<br />{a.state} {a.pincode}</span></Option>)}</div> : <button onClick={() => setAdding(true)} className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#a9c9b5] py-8 font-bold text-leaf"><MapPin className="size-5" />Add your delivery address</button>}
          </Step>
          <Step n={2} title="Delivery option"><div className="grid gap-3 sm:grid-cols-3">{DELIVERY_OPTIONS.map((d) => <Option key={d.id} name="delivery" checked={option === d.id} onChange={() => setOption(d.id)}><b className="block">{d.label}</b><span className="block text-sm text-sub">{d.note}</span><span className="text-sm font-bold">{d.extra ? `+ ₹${d.extra}` : 'No extra charge'}</span></Option>)}</div></Step>
          <Step n={3} title="Payment method"><div className="grid gap-3 sm:grid-cols-2">{METHODS.map(([m, I, note]) => <Option key={m} name="method" checked={method === m} onChange={() => setMethod(m)}><span className="flex items-center gap-2 font-bold"><I className="size-5 text-fresh" />{m}</span><span className="text-sm text-sub">{note}</span></Option>)}</div></Step>
        </div>
        <aside className="card space-y-5 p-5 lg:sticky lg:top-[142px]"><h2 className="text-xl">Order summary</h2><MiniItems items={items} /><CouponBox items={items} coupons={coupons} coupon={coupon} loading={couponLoading} loadError={couponError} /><PriceLines totals={totals} coupon={coupon} /><ErrorNote>{blocked ? 'An item is out of stock. Update your cart to continue.' : error}</ErrorNote><Button variant="gold" size="lg" full iconRight={ArrowRight} disabled={blocked} onClick={next}>Continue to Payment</Button><DemoNote>Demo checkout. No money will be taken.</DemoNote></aside>
      </div>
      <Modal open={adding} onClose={() => setAdding(false)} title="Add delivery address" wide><AddressForm user={user} onSave={saveAddress} onCancel={() => setAdding(false)} /></Modal>
    </div>
  )
}
