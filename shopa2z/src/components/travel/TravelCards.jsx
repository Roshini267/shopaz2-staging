import { Check, MapPin } from 'lucide-react'
import { Button } from '@/components/common/Button'
import { SceneArt } from '@/components/common/SceneArt'
import { Stars } from '@/components/common/ui'
import { inr } from '@/utils/format'

export const HotelCard = ({ h, onAsk }) => (
  <li className="card flex flex-col overflow-hidden transition hover:shadow-lift"><SceneArt sky={h.sky} image={h.image} className="h-44" /><div className="flex flex-1 flex-col p-5"><div className="flex items-start justify-between gap-3"><h3 className="text-lg">{h.name}</h3><Stars value={h.rating} /></div><p className="flex items-center gap-1.5 text-sm text-sub"><MapPin className="size-4" />{h.city}, {h.type}</p><ul className="my-3 flex flex-wrap gap-1.5">{h.amenities.map((a) => <li key={a} className="rounded-full bg-mist px-2.5 py-1 text-xs font-semibold">{a}</li>)}</ul><div className="mt-auto flex items-center justify-between gap-3"><p className="num"><b className="text-xl">{inr(h.price)}</b> <span className="text-sm text-sub">per night</span></p><Button size="sm" onClick={onAsk}>Enquire</Button></div></div></li>
)
export const PackageCard = ({ p, onAsk }) => (
  <li className="card flex flex-col overflow-hidden transition hover:shadow-lift"><SceneArt sky={p.sky} image={p.image} className="h-40" /><div className="flex flex-1 flex-col p-5"><p className="text-sm font-bold text-fresh">{p.days}</p><h3 className="text-lg">{p.name}</h3><ul className="my-3 space-y-1.5 text-[15px]">{p.includes.map((i) => <li key={i} className="flex items-center gap-2"><Check className="size-4 text-fresh" />{i}</li>)}</ul>{p.note && <p className="mb-3 rounded-lg bg-[#fff9e6] px-3 py-2 text-sm text-[#594000]">{p.note}</p>}<div className="mt-auto flex items-center justify-between gap-3"><p className="num"><b className="text-xl">{inr(p.price)}</b> <span className="text-sm text-sub">per person</span></p><Button size="sm" onClick={onAsk}>Enquire</Button></div></div></li>
)
export const askHotel = (h, date) => ({ kind: 'Hotel', title: 'Enquire about a stay', subject: `${h.name}, ${h.city}`, date })
export const askPackage = (p) => ({ kind: 'Travel package', title: 'Enquire about a package', subject: `${p.name}, ${p.days}` })
