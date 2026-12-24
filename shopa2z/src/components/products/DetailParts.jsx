import { useState } from 'react'
import { Button } from '@/components/common/Button'
import { Async, EmptyState, ErrorNote, Stars } from '@/components/common/ui'
import { TextArea } from '@/components/forms/Fields'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { useQuery } from '@/hooks/useQuery'
import { orderService, productService } from '@/services'
import { compact, date } from '@/utils/format'
import { MessageSquare, Star, ZoomIn } from 'lucide-react'
import { Modal } from '@/components/common/Modal'

const FALLBACK_IMG = '/assets/images/catalog/cat-bag.webp'
const onImgErr = (e) => { if (!e.currentTarget.dataset.fb) { e.currentTarget.dataset.fb = '1'; e.currentTarget.src = FALLBACK_IMG } }

export function Gallery({ product }) {
  const imgs = product.images?.length ? product.images : [product.image || FALLBACK_IMG]
  const views = imgs.length > 1 ? imgs.map((src) => ({ src, style: {} })) : [{ src: imgs[0], style: {}, label: 'Full view' }, { src: imgs[0], style: { transform: 'scale(1.7)', transformOrigin: '30% 30%' }, label: 'Close-up, upper part' }, { src: imgs[0], style: { transform: 'scale(1.7)', transformOrigin: '70% 75%' }, label: 'Close-up, lower part' }]
  const [i, setI] = useState(0)
  const [zoom, setZoom] = useState(false)
  const v = views[i] ?? views[0]
  return (
    <div className="grid gap-3 sm:grid-cols-[76px_1fr]">
      <div className="order-last flex gap-3 sm:order-first sm:flex-col">{views.map((x, k) => <button key={k} onClick={() => setI(k)} aria-label={x.label ?? `Photo ${k + 1}`} aria-pressed={k === i} className={`size-[72px] overflow-hidden rounded-xl border-2 bg-white p-1 ${k === i ? 'border-gold' : 'border-line hover:border-fresh'}`}><img src={x.src} onError={onImgErr} alt="" className="size-full object-contain" style={x.style} /></button>)}</div>
      <button onClick={() => setZoom(true)} aria-label="Open larger photo" className="card group relative grid aspect-square max-h-[480px] w-full place-items-center overflow-hidden p-6"><img src={v.src} onError={onImgErr} alt={product.name} className="max-h-full max-w-full object-contain transition duration-300" style={v.style} /><ZoomIn className="absolute right-4 bottom-4 size-6 text-sub" /></button>
      <Modal open={zoom} onClose={() => setZoom(false)} title={product.name} wide><img src={v.src} onError={onImgErr} alt={product.name} className="mx-auto max-h-[70dvh] w-full object-contain" /></Modal>
    </div>
  )
}

export function Reviews({ product }) {
  const { user } = useAuth()
  const toast = useToast()
  const q = useQuery(() => productService.listReviews(product.id), [product.id], ['reviews'])
  const bought = useQuery(() => (user ? orderService.list({ customerId: user.id, status: 'Delivered' }) : Promise.resolve([])), [user?.id], ['orders'])
  const isMine = (r) => Boolean(user && (r.userId === user.id || r.user === user.id || r.user?._id === user.id))
  const canReview = bought.data?.some((o) => o.items.some((i) => i.productId === product.id)) && !q.data?.some(isMine)
  const [rating, setRating] = useState(0)
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const send = async (e) => {
    e.preventDefault()
    if (!rating) return setError('Choose a star rating')
    if (text.trim().length < 5) return setError('Write a few words about the product')
    setBusy(true)
    setError('')
    try {
      await productService.addReview(product.id, { userId: user.id, name: user.name, rating, text: text.trim() })
      setRating(0); setText(''); q.reload(); toast.success('Thanks for your review')
    } catch (err) {
      setError(err?.message || 'Could not post review right now. Please try again.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center gap-4"><h2 className="text-2xl">Ratings & reviews</h2><Stars value={product.rating} count={product.reviews ? compact(product.reviews) : null} /></div>
      {canReview && (
        <form onSubmit={send} className="card mb-4 space-y-3 p-5"><p className="font-bold">How was it?</p>
          <div className="flex" role="group" aria-label="Star rating">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" onClick={() => setRating(n)} aria-label={`${n} star${n > 1 ? 's' : ''}`} aria-pressed={rating === n} className="p-1"><Star className={`size-7 ${n <= rating ? 'fill-[#f7b500] text-[#f7b500]' : 'text-[#b9beb8]'}`} /></button>)}</div>
          <TextArea id="review" label="Your review" rows={3} value={text} onChange={(e) => setText(e.target.value)} /><ErrorNote>{error}</ErrorNote><Button type="submit" busy={busy}>Post review</Button>
        </form>
      )}
      <Async query={q} rows={2} empty={<EmptyState icon={MessageSquare} title="No reviews yet" text="Buyers can add one after delivery." />}>{(list) => <ul className="grid gap-3 md:grid-cols-2">{list.map((r) => <li key={r.id} className="card p-4"><div className="flex items-center justify-between gap-3"><b>{r.name}</b><Stars value={r.rating} /></div><p className="mt-2 text-[#333733]">{r.text}</p><p className="mt-2 text-sm text-sub">{date(r.date)}{r.productId === '*' && ', sample review'}</p></li>)}</ul>}</Async>
    </section>
  )
}
