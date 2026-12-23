export const FREE_DELIVERY_ABOVE = 499
export const DELIVERY_OPTIONS = [
  { id: 'Standard', label: 'Standard delivery', note: '2 to 4 days', extra: 0 },
  { id: 'Express', label: 'Express delivery', note: 'Next day in most cities', extra: 60 },
  { id: 'Morning slot', label: 'Morning slot', note: '6 AM to 9 AM, good for fresh produce', extra: 30 },
]

/** Returns '' when the coupon can be used, or the reason it cannot. */
export function couponProblem(coupon, items) {
  if (!coupon) return 'This coupon code is not valid'
  if (coupon.used) return 'This coupon has already been used'
  const base = eligible(coupon, items)
  if (coupon.produceOnly && !base) return 'This coupon works only on farm produce'
  if (base < coupon.minimum) return `Add items worth ₹${coupon.minimum - base} more to use this coupon`
  return ''
}
const eligible = (coupon, items) => items.filter((i) => !coupon.produceOnly || i.kind === 'produce').reduce((s, i) => s + i.price * i.qty, 0)

export function calcTotals(items, coupon = null, deliveryOption = 'Standard') {
  const mrp = items.reduce((s, i) => s + (i.mrp || i.price) * i.qty, 0)
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0)
  let discount = 0
  if (coupon && !couponProblem(coupon, items)) {
    const base = eligible(coupon, items)
    discount = Math.min(coupon.type === 'percent' ? Math.min((base * coupon.value) / 100, coupon.cap ?? Infinity) : coupon.value, base)
  }
  discount = Math.round(discount)
  const extra = DELIVERY_OPTIONS.find((d) => d.id === deliveryOption)?.extra ?? 0
  const delivery = items.length ? (subtotal >= FREE_DELIVERY_ABOVE ? 0 : 40) + extra : 0
  return { mrp, subtotal, savings: mrp - subtotal, discount, delivery, total: subtotal - discount + delivery }
}
