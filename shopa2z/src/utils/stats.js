const DAY = 86400000

/** Buckets orders into the last `days` days. Cancelled orders are left out. */
export function salesByDay(orders, days = 30, step = days > 31 ? 7 : days > 14 ? 3 : 1) {
  const n = Math.ceil(days / step)
  const start = new Date(); start.setHours(24, 0, 0, 0)
  const buckets = Array.from({ length: n }, (_, i) => {
    const from = new Date(start.getTime() - (n - i) * step * DAY)
    return { label: from.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), from: from.getTime(), value: 0, orders: 0 }
  })
  orders.filter((o) => o.status !== 'Cancelled').forEach((o) => {
    const b = buckets[Math.floor((new Date(o.date) - buckets[0].from) / (step * DAY))]
    if (b) { b.value += o.subtotal; b.orders += 1 }
  })
  return buckets
}
export const within = (rows, days) => rows.filter((r) => Date.now() - new Date(r.date) <= days * DAY)
export const revenue = (orders) => orders.filter((o) => o.status !== 'Cancelled').reduce((s, o) => s + o.subtotal, 0)
export function topProducts(orders, key = 'revenue', limit = 6) {
  const map = {}
  orders.filter((o) => o.status !== 'Cancelled').forEach((o) => o.items.forEach((i) => {
    const m = (map[i.name] ??= { label: i.name, revenue: 0, qty: 0 })
    m.revenue += i.price * i.qty; m.qty += i.qty
  }))
  return Object.values(map).sort((a, b) => b[key] - a[key]).slice(0, limit)
}
export const countBy = (rows, fn) => rows.reduce((m, r) => ({ ...m, [fn(r)]: (m[fn(r)] ?? 0) + 1 }), {})
