import { Link } from 'react-router-dom'

/** `tone="light"` is for dark backgrounds. */
export const Logo = ({ tone = 'light', className = 'h-12', to = '/' }) => (
  <Link to={to} aria-label="ShopA2Z home" className="inline-block shrink-0 rounded-lg"><img src={`/assets/logo/logo-${tone}.svg`} alt="ShopA2Z. Everything You Need. One Destination." className={`w-auto ${className}`} /></Link>
)
