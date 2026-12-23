import { inr } from '@/utils/format'

export function PriceLines({ totals, coupon }) {
  const rows = [['Price', inr(totals.mrp)], totals.savings > 0 && ['Product discount', `− ${inr(totals.savings)}`, true], totals.discount > 0 && [`Coupon${coupon ? ` (${coupon.id})` : ''}`, `− ${inr(totals.discount)}`, true], ['Delivery', totals.delivery ? inr(totals.delivery) : 'Free', !totals.delivery]].filter(Boolean)
  return (
    <dl className="num space-y-2.5 text-[15px]">
      {rows.map(([l, v, good]) => <div key={l} className="flex justify-between gap-4"><dt>{l}</dt><dd className={`font-semibold ${good ? 'text-leaf' : ''}`}>{v}</dd></div>)}
      <div className="flex justify-between gap-4 border-t border-line pt-3 text-lg font-extrabold"><dt>Total payable</dt><dd>{inr(totals.total)}</dd></div>
    </dl>
  )
}
export const MiniItems = ({ items }) => <ul className="mb-4 max-h-64 space-y-3 overflow-y-auto">{items.map((i) => <li key={i.id ?? i.productId} className="flex items-center gap-3"><img src={i.image} alt="" className="size-12 shrink-0 rounded-lg border border-line bg-white object-contain p-0.5" /><span className="min-w-0 flex-1"><span className="block truncate font-semibold">{i.name}</span><span className="num text-sm text-sub">{i.qty} × {inr(i.price)}</span></span><span className="num font-bold">{inr(i.price * i.qty)}</span></li>)}</ul>
