import { Table2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

export const SERIES = ['#26865C', '#D99A00', '#2F6FD0', '#B5472F']

function useWidth() {
  const ref = useRef(null)
  const [w, setW] = useState(0)
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setW(e.contentRect.width))
    o.observe(ref.current)
    return () => o.disconnect()
  }, [])
  return [ref, w]
}
const nice = (max) => {
  const raw = (max || 1) / 4
  const p = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw)
  return Array.from({ length: Math.ceil(max / step - 1e-9) + 1 || 2 }, (_, i) => i * step)
}

/** Card with title, optional legend, and a table view of the same numbers. */
export function ChartCard({ title, sub, data, series, format = String, children, className = '' }) {
  const [table, setTable] = useState(false)
  return (
    <section className={`card p-4 sm:p-5 ${className}`}>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div><h3 className="text-[17px]">{title}</h3>{sub && <p className="text-sm text-sub">{sub}</p>}</div>
        <button onClick={() => setTable(!table)} aria-pressed={table} className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-bold text-sub hover:bg-mist hover:text-ink"><Table2 className="size-4" />{table ? 'Chart' : 'Table'}</button>
      </div>
      {series.length > 1 && <ul className="mb-2 flex flex-wrap gap-4 text-sm text-[#404440]">{series.map((s, i) => <li key={s.key} className="flex items-center gap-2"><span className="size-2.5 rounded-sm" style={{ background: SERIES[i] }} />{s.label}</li>)}</ul>}
      {table ? (
        <div className="max-h-64 overflow-auto"><table className="w-full text-sm"><thead><tr className="border-b border-line text-left text-sub"><th className="py-2 font-semibold">Label</th>{series.map((s) => <th key={s.key} className="py-2 text-right font-semibold">{s.label}</th>)}</tr></thead><tbody className="num divide-y divide-line">{data.map((d) => <tr key={d.label}><td className="py-1.5">{d.label}</td>{series.map((s) => <td key={s.key} className="py-1.5 text-right">{format(d[s.key])}</td>)}</tr>)}</tbody></table></div>
      ) : children}
    </section>
  )
}

const Tip = ({ x, w, children }) => <div className="pointer-events-none absolute top-0 z-10 rounded-lg bg-forest px-3 py-2 text-xs whitespace-nowrap text-white shadow-lift" style={{ left: Math.min(Math.max(x, 60), w - 60), transform: 'translateX(-50%)' }}>{children}</div>

/** Line chart with crosshair. One y axis only. */
export function LineChart({ data, series, format = String, height = 230, fromZero = true, label }) {
  const [ref, w] = useWidth()
  const [hover, setHover] = useState(null)
  const all = data.flatMap((d) => series.map((s) => d[s.key]))
  const hi = Math.max(...all), lo = fromZero ? 0 : Math.min(...all)
  const pad = fromZero ? 0 : Math.max(1, Math.floor(lo - (hi - lo) * 0.4))
  const ticks = nice(hi - pad).map((t) => t + pad)
  const top = ticks.at(-1)
  const L = 60, R = 14, T = 12, B = 26
  const X = (i) => L + (i * (w - L - R)) / Math.max(1, data.length - 1)
  const Y = (v) => T + (1 - (v - pad) / (top - pad)) * (height - T - B)
  const every = Math.ceil(data.length / Math.max(2, Math.floor(w / 80)))
  const move = (e) => {
    const box = ref.current.getBoundingClientRect()
    setHover(Math.min(data.length - 1, Math.max(0, Math.round(((e.clientX - box.left - L) / (w - L - R)) * (data.length - 1)))))
  }
  const keys = (e) => {
    const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (d) { e.preventDefault(); setHover((h) => Math.min(data.length - 1, Math.max(0, (h ?? data.length - 1) + d))) }
  }
  return (
    <div ref={ref} className="relative" style={{ height }}>
      {w > 0 && (
        <svg width={w} height={height} role="img" aria-label={label} tabIndex={0} onKeyDown={keys} onBlur={() => setHover(null)} onPointerMove={move} onPointerLeave={() => setHover(null)} className="touch-pan-y">
          {ticks.map((t) => <g key={t}><line x1={L} x2={w - R} y1={Y(t)} y2={Y(t)} stroke="#e6e8e4" /><text x={L - 8} y={Y(t) + 4} textAnchor="end" fontSize="11" fill="#5f625f">{format(t)}</text></g>)}
          {data.map((d, i) => i % every === 0 && <text key={d.label} x={X(i)} y={height - 6} textAnchor={i ? 'middle' : 'start'} fontSize="11" fill="#5f625f">{d.label}</text>)}
          {hover !== null && <line x1={X(hover)} x2={X(hover)} y1={T} y2={height - B} stroke="#9aa39b" />}
          {series.map((s, k) => {
            const path = data.map((d, i) => `${i ? 'L' : 'M'}${X(i)} ${Y(d[s.key])}`).join('')
            const at = hover ?? data.length - 1
            return <g key={s.key}>{series.length === 1 && <path d={`${path}L${X(data.length - 1)} ${height - B}L${L} ${height - B}Z`} fill={SERIES[k]} opacity=".1" />}<path d={path} fill="none" stroke={SERIES[k]} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /><circle cx={X(at)} cy={Y(data[at][s.key])} r="4.5" fill={SERIES[k]} stroke="#fff" strokeWidth="2" /></g>
          })}
        </svg>
      )}
      {hover !== null && <Tip x={X(hover)} w={w}><p className="text-white/75">{data[hover].label}</p>{series.map((s, k) => <p key={s.key} className="flex items-center gap-2"><span className="h-0.5 w-3" style={{ background: SERIES[k] }} /><b>{format(data[hover][s.key])}</b> {s.label}</p>)}</Tip>}
    </div>
  )
}

/** Horizontal bars: best for comparing named things. */
export function BarList({ data, valueKey = 'value', format = String }) {
  const max = Math.max(...data.map((d) => d[valueKey]), 1)
  if (!data.length) return <p className="py-6 text-center text-sm text-sub">No data for this period</p>
  return <ul className="space-y-3">{data.map((d) => <li key={d.label} className="group" title={`${d.label}: ${format(d[valueKey])}`}><div className="mb-1 flex justify-between gap-3 text-sm"><span className="truncate">{d.label}</span><span className="num font-bold">{format(d[valueKey])}</span></div><div className="h-3 rounded-r bg-mist"><div className="h-full rounded-r transition group-hover:brightness-110" style={{ width: `${(d[valueKey] / max) * 100}%`, minWidth: d[valueKey] ? 3 : 0, background: SERIES[0] }} /></div></li>)}</ul>
}

/** Vertical columns for a short run of time periods. */
export function ColumnChart({ data, valueKey = 'value', format = String, height = 230, label }) {
  const [ref, w] = useWidth()
  const [hover, setHover] = useState(null)
  const ticks = nice(Math.max(...data.map((d) => d[valueKey]), 1))
  const top = ticks.at(-1)
  const L = 60, T = 12, B = 26, band = (w - L - 6) / data.length, bw = Math.min(24, band * 0.6)
  const Y = (v) => T + (1 - v / top) * (height - T - B)
  const every = Math.ceil(data.length / Math.max(2, Math.floor(w / 62)))
  return (
    <div ref={ref} className="relative" style={{ height }}>
      {w > 0 && (
        <svg width={w} height={height} role="img" aria-label={label}>
          {ticks.map((t) => <g key={t}><line x1={L} x2={w - 6} y1={Y(t)} y2={Y(t)} stroke="#e6e8e4" /><text x={L - 8} y={Y(t) + 4} textAnchor="end" fontSize="11" fill="#5f625f">{format(t)}</text></g>)}
          {data.map((d, i) => {
            const x = L + band * i + (band - bw) / 2, y = Y(d[valueKey]), b = height - B, r = Math.min(4, b - y)
            return (
              <g key={d.label} onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} tabIndex={0} aria-label={`${d.label}: ${format(d[valueKey])}`}>
                <rect x={L + band * i} y={T} width={band} height={height - T - B} fill="transparent" />
                {d[valueKey] > 0 && <path d={`M${x} ${b}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + bw - r}Q${x + bw} ${y} ${x + bw} ${y + r}V${b}Z`} fill={hover === i ? '#1c6b48' : SERIES[0]} />}
                {i % every === 0 && <text x={x + bw / 2} y={height - 6} textAnchor="middle" fontSize="11" fill="#5f625f">{d.label}</text>}
              </g>
            )
          })}
        </svg>
      )}
      {hover !== null && <Tip x={L + band * (hover + 0.5)} w={w}><b>{format(data[hover][valueKey])}</b> <span className="text-white/75">{data[hover].label}</span></Tip>}
    </div>
  )
}
