import { commodities } from '@/data/market'

/**
 * DEMO ONLY. This is not AI. It reads the main colour of the photo and suggests
 * crops of a similar colour. Replace `identifyCrop` with a call to a vision API.
 */
export async function identifyCrop(dataUrl) {
  const img = new Image()
  img.src = dataUrl
  await img.decode()
  const c = document.createElement('canvas')
  c.width = c.height = 48
  const ctx = c.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(img, 0, 0, 48, 48)
  const { data } = ctx.getImageData(0, 0, 48, 48)
  let x = 0, y = 0, weight = 0
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255]
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min
    if (d < 0.15) continue
    const h = (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4) * (Math.PI / 3)
    x += Math.cos(h) * d; y += Math.sin(h) * d; weight += d
  }
  await new Promise((r) => setTimeout(r, 700))
  if (weight < 25) return []
  const hue = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360
  return commodities
    .map((crop) => ({ ...crop, gap: Math.min(Math.abs(crop.hue - hue), 360 - Math.abs(crop.hue - hue)) }))
    .sort((a, b) => a.gap - b.gap)
    .slice(0, 3)
}
