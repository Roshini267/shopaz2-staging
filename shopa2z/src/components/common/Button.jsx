import { LoaderCircle } from 'lucide-react'
import { Link } from 'react-router-dom'

const looks = {
  gold: 'bg-gold text-forest hover:bg-[#ffd55e] shadow-sm',
  green: 'bg-leaf text-white hover:bg-[#0f6326]',
  brand: 'bg-brand text-white hover:bg-[#0b4d3a]',
  outline: 'border border-[#cbd2ca] bg-white text-ink hover:border-brand hover:bg-ivory',
  light: 'border border-white/80 text-white hover:bg-white/10',
  ghost: 'text-brand hover:bg-brand/8',
  danger: 'bg-[#b3161f] text-white hover:bg-[#97101a]',
}
const sizes = { sm: 'min-h-9 px-3.5 text-[13px] rounded-lg', md: 'min-h-11 px-5 text-[15px] rounded-xl', lg: 'min-h-13 px-7 text-base rounded-xl' }

/** Renders a link when `to` or `href` is set, otherwise a button. */
export function Button({ variant = 'brand', size = 'md', icon: Icon, iconRight: Right, busy, full, className = '', children, to, href, ...rest }) {
  const cls = `inline-flex items-center justify-center gap-2 font-bold whitespace-nowrap transition active:scale-[.98] disabled:opacity-55 disabled:active:scale-100 ${looks[variant]} ${sizes[size]} ${full ? 'w-full' : ''} ${className}`
  const body = <>{busy ? <LoaderCircle className="size-[1.15em] animate-spin" /> : Icon && <Icon className="size-[1.15em] shrink-0" />}{children}{Right && <Right className="size-[1.15em] shrink-0" />}</>
  if (to) return <Link to={to} className={cls} {...rest}>{body}</Link>
  if (href) return <a href={href} target="_blank" rel="noopener noreferrer" className={cls} {...rest}>{body}</a>
  return <button type="button" className={cls} {...rest} disabled={busy || rest.disabled}>{body}</button>
}
