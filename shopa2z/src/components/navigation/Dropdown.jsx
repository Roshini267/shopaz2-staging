import { ChevronDown } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

/** Opens on hover for mice, on click for touch and keyboard. */
export function Dropdown({ button, items, align = 'left', className = '', buttonClass = '', children, width = 'w-60' }) {
  const [open, setOpen] = useState(false)
  const box = useRef(null)
  const timer = useRef()
  const loc = useLocation()
  useEffect(() => setOpen(false), [loc])
  const hover = (on) => (e) => {
    if (e.pointerType !== 'mouse') return
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setOpen(on), on ? 60 : 160)
  }
  return (
    <div ref={box} className={`relative ${className}`} onPointerEnter={hover(true)} onPointerLeave={hover(false)} onBlur={(e) => !box.current.contains(e.relatedTarget) && setOpen(false)} onKeyDown={(e) => { if (e.key === 'Escape') { setOpen(false); box.current.querySelector('button').focus() } }}>
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className={buttonClass}>{button}<ChevronDown className={`size-4 transition ${open ? 'rotate-180' : ''}`} aria-hidden /></button>
      {open && (
        <div className={`absolute top-full z-50 pt-2 ${align === 'right' ? 'right-0' : 'left-0'}`}>
          <div className={`${width} animate-pop rounded-xl bg-white p-1.5 text-ink shadow-lift`}>
            {items?.map((i) => <Link key={i.label} to={i.to} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-medium hover:bg-ivory"><i.icon className="size-[18px] text-fresh" />{i.label}</Link>)}
            {children}
          </div>
        </div>
      )}
    </div>
  )
}
