const DAY = 86400000
export const daysAgo = (n) => new Date(Date.now() - n * DAY).toISOString()
export const daysAhead = (n) => new Date(Date.now() + n * DAY).toISOString()

export const inr = (n) => `₹${Math.round(Number(n) || 0).toLocaleString('en-IN')}`
export const inrShort = (n) => {
  if (n >= 1e7) return `₹${(n / 1e7).toFixed(2)}Cr`
  if (n >= 1e5) return `₹${(n / 1e5).toFixed(2)}L`
  return inr(n)
}
export const compact = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace('.0', '')}K` : String(n))
export const date = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
export const dateTime = (d) => new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
export const discountOf = (p) => (p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0)
export const plural = (n, one, many = `${one}s`) => `${n.toLocaleString('en-IN')} ${n === 1 ? one : many}`
/** yyyy-mm-dd in local time, for <input type="date"> */
export const inputDate = (offset = 0) => {
  const d = new Date(Date.now() + offset * DAY)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
