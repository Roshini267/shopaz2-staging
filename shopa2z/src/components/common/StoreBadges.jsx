import { Apple, Play } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

/** The mobile app is not published yet, so both badges lead to the notify-me page. */
export function StoreBadges() {
  const go = useNavigate()
  return <div className="flex flex-wrap gap-3">{[[Play, 'Google Play'], [Apple, 'App Store']].map(([I, name]) => <button key={name} onClick={() => go('/app')} className="flex min-h-14 items-center gap-3 rounded-xl border border-white/50 bg-black px-4 text-left text-white hover:border-gold"><I className="size-7" fill="currentColor" strokeWidth={1} /><span className="leading-tight"><small className="block text-[11px]">Coming soon on</small><b className="text-lg">{name}</b></span></button>)}</div>
}
