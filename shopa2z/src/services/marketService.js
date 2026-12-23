import { commodities, markets } from '@/data/market'

/** Repeatable pseudo-random numbers, so sample charts look the same on every visit. */
const seeded = (text) => {
  let s = [...text].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}

function build(c, market, days) {
  const rnd = seeded(c.id + market)
  const shift = (rnd() - 0.5) * c.swing
  let v = c.base + shift
  const all = Array.from({ length: 90 }, (_, i) => {
    v += (rnd() - 0.5) * c.swing * 0.32 + (c.base + shift - v) * 0.08
    const d = new Date()
    d.setDate(d.getDate() - (89 - i))
    return { date: d.toISOString(), price: Math.max(2, Math.round(v * 10) / 10) }
  })
  const history = all.slice(-days)
  const modal = history.at(-1).price
  const weekAgo = all.at(-8).price
  return { commodityId: c.id, name: c.name, image: c.image, market, unit: 'kg', modal, min: Math.round(modal * 0.84), max: Math.round(modal * 1.17), change: Math.round(((modal - weekAgo) / weekAgo) * 1000) / 10, history, source: 'sample' }
}

/**
 * Sample market-price series (clearly labelled in UI as sample data — no AGMARKNET API connected yet).
 */
export const marketService = {
  commodities: async () => structuredClone(commodities),
  price: async (id, market, days = 30) => build(commodities.find((c) => c.id === id), market, days),
  overview: async (market) => commodities.map((c) => build(c, market, 30)),
  compare: async (id) => markets.map((m) => build(commodities.find((c) => c.id === id), m, 7)),
}

/** Farmers selling direct usually land between the mandi price and retail. */
export const suggestPrice = (modal, grade = 'A') => Math.round(modal * ({ A: 1.12, B: 1.02, C: 0.9 }[grade] ?? 1))
