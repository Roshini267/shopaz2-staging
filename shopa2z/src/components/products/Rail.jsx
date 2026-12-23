import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

/** Horizontal row that scrolls by swipe, or by the round arrow buttons. */
export function Rail({ children, label, item = 'w-[46%] sm:w-[31%] md:w-[23.5%] lg:w-[calc((100%-5rem)/6)]' }) {
  const ref = useRef(null)
  const [edge, setEdge] = useState({ start: true, end: false })
  const measure = () => { const e = ref.current; if (e) setEdge({ start: e.scrollLeft < 8, end: e.scrollLeft + e.clientWidth > e.scrollWidth - 8 }) }
  useEffect(() => { measure(); const o = new ResizeObserver(measure); o.observe(ref.current); return () => o.disconnect() }, [children])
  const move = (d) => ref.current.scrollBy({ left: d * ref.current.clientWidth * 0.8, behavior: 'smooth' })
  const b = 'absolute top-1/2 z-10 grid size-11 -translate-y-1/2 place-items-center rounded-full border border-line bg-white shadow-lift hover:bg-ivory disabled:invisible max-sm:hidden'
  return (
    <div className="relative">
      <ul ref={ref} onScroll={measure} aria-label={label} className="no-bar -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 py-1.5 sm:mx-0 sm:scroll-px-0 sm:gap-4 sm:px-0">{children.map((c) => <li key={c.key} className={`shrink-0 snap-start ${item}`}>{c}</li>)}</ul>
      <button className={`${b} -left-4`} disabled={edge.start} onClick={() => move(-1)} aria-label="Show previous"><ArrowLeft className="size-5" /></button>
      <button className={`${b} -right-4`} disabled={edge.end} onClick={() => move(1)} aria-label="Show more"><ArrowRight className="size-5" /></button>
    </div>
  )
}
