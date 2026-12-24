import { TicketPercent, X } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/common/Button'
import { useAuth } from '@/context/AuthContext'
import { useShop } from '@/context/ShopContext'
import { useQuery } from '@/hooks/useQuery'
import { couponService } from '@/services'
import { USE_MOCK } from '@/services/apiClient'
import { couponProblem } from '@/utils/pricing'

/** Loads coupons this shopper may use, plus the one that is applied now. */
export function useCoupon(items) {
  const { user } = useAuth()
  const { couponId } = useShop()
  const { data = [], loading, error } = useQuery(() => couponService.list(), [], ['coupons'])
  const mine = data.filter((c) => !c.used && (!c.ownerId || c.ownerId === user?.id))
  const found = mine.find((c) => c.id === couponId)
  return {
    coupons: mine,
    coupon: found && !couponProblem(found, items) ? found : null,
    loading,
    error,
  }
}

export function CouponBox({ items, coupons, coupon, loading = false, loadError = null }) {
  const { setCouponId } = useShop()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const apply = async (raw) => {
    const id = raw.trim().toUpperCase()
    if (!id) return setError('Enter a coupon code')
    setError('')

    if (!USE_MOCK) {
      const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0)
      setBusy(true)
      try {
        const res = await couponService.validate(id, subtotal)
        if (!res?.valid) {
          setError('Coupon code is invalid or not eligible for this order')
          return
        }
        setCouponId(res.code || id)
        setCode('')
      } catch (e) {
        setError(e?.message || 'Could not validate coupon right now')
      } finally {
        setBusy(false)
      }
      return
    }

    const bad = couponProblem(coupons.find((c) => c.id === id), items)
    setError(bad)
    if (!bad) { setCouponId(id); setCode('') }
  }

  if (coupon) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-[#a9d5b8] bg-[#eef8f0] p-3">
        <TicketPercent className="size-6 shrink-0 text-leaf" />
        <span className="flex-1 text-sm"><b className="block">{coupon.id} applied</b>{coupon.label}</span>
        <button onClick={() => setCouponId(null)} aria-label="Remove coupon" className="rounded-lg p-1.5 hover:bg-white"><X className="size-5" /></button>
      </div>
    )
  }

  return (
    <div>
      <form onSubmit={(e) => { e.preventDefault(); apply(code) }} className="flex gap-2">
        <input value={code} onChange={(e) => { setCode(e.target.value); setError('') }} placeholder="Coupon code" aria-label="Coupon code" className="field uppercase placeholder:normal-case" />
        <Button type="submit" variant="outline" busy={busy}>Apply</Button>
      </form>
      {error && <p role="alert" className="mt-1.5 text-sm font-medium text-[#a3121c]">{error}</p>}
      {loadError && !error && <p className="mt-1.5 text-xs text-sub">Could not load available offers right now.</p>}
      {loading ? (
        <p className="mt-2.5 text-xs text-sub">Loading available coupons…</p>
      ) : coupons.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {coupons.map((c) => (
            <button key={c.id} disabled={busy} onClick={() => apply(c.id)} title={c.label} className="rounded-lg border border-dashed border-fresh bg-[#f2f9f3] px-2.5 py-1.5 text-left text-xs hover:bg-[#e2f3e7] disabled:opacity-60">
              <b className="block text-leaf">{c.id}</b>{c.label}
            </button>
          ))}
        </div>
      ) : (
        <p className="mt-2.5 text-xs text-sub">No active coupons right now.</p>
      )}
    </div>
  )
}
