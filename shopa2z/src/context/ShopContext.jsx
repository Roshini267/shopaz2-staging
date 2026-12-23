import { createContext, useContext, useMemo, useState } from 'react'
import { useStored } from '@/hooks/useStored'
import { useQuery } from '@/hooks/useQuery'
import { productService } from '@/services'
import { useToast } from './ToastContext'

const Ctx = createContext(null)

/** Cart, wishlist, delivery location and recent searches. Cart rows hold only id and qty; prices always come from the catalogue. */
export function ShopProvider({ children }) {
  const toast = useToast()
  const [cart, setCart] = useStored('shopa2z:cart', [])
  const [wishlist, setWishlist] = useStored('shopa2z:wishlist', [])
  const [place, setPlace] = useStored('shopa2z:place', { city: 'Kuppam, AP', pincode: '517425' })
  const [recent, setRecent] = useStored('shopa2z:recent', [])
  const [couponId, setCouponId] = useStored('shopa2z:coupon', null)
  const [checkout, setCheckout] = useState(null)
  const { data: products, loading } = useQuery(() => productService.list({ limit: 100 }), [], ['products'])

  const value = useMemo(() => {
    const byId = new Map((products ?? []).map((p) => [p.id, p]))
    const items = cart.map((c) => byId.has(c.id) && { ...byId.get(c.id), qty: c.qty }).filter(Boolean)
    const usable = (i) => i.status === 'Live' && i.stock >= i.qty
    const add = (product, qty = 1, quiet) => {
      const have = cart.find((c) => c.id === product.id)?.qty ?? 0
      if (have + qty > product.stock) {
        toast.error(product.stock ? `Only ${product.stock} in stock${have ? `, and ${have} already in your cart` : ''}` : `${product.name} is out of stock`)
        return false
      }
      setCart((c) => (have ? c.map((x) => (x.id === product.id ? { ...x, qty: x.qty + qty } : x)) : [...c, { id: product.id, qty }]))
      if (!quiet) toast.success(`${product.name} added to cart`, { label: 'View cart', to: '/cart' })
      return true
    }
    const remove = (id) => setCart((c) => c.filter((x) => x.id !== id))
    return {
      products: products ?? [], loading: loading && !products, items, count: cart.length, blocked: items.some((i) => !usable(i)),
      add, remove, clear: () => { setCart([]); setCouponId(null) },
      setQty: (id, qty) => {
        const stock = byId.get(id)?.stock ?? 0
        if (qty > stock) return toast.error(`Only ${stock} in stock`)
        if (qty < 1) return remove(id)
        setCart((c) => c.map((x) => (x.id === id ? { ...x, qty } : x)))
      },
      wishlist, wished: (id) => wishlist.includes(id),
      toggleWish: (p) => {
        const on = wishlist.includes(p.id)
        setWishlist((w) => (on ? w.filter((x) => x !== p.id) : [p.id, ...w]))
        toast.success(on ? 'Removed from wishlist' : 'Saved to wishlist', on ? undefined : { label: 'View', to: '/wishlist' })
      },
      place, setPlace, recent,
      addRecent: (q) => setRecent((r) => [q, ...r.filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, 6)),
      clearRecent: () => setRecent([]),
      couponId, setCouponId, checkout, setCheckout,
    }
  }, [products, loading, cart, wishlist, place, recent, couponId, checkout, toast, setCart, setWishlist, setPlace, setRecent, setCouponId])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
export const useShop = () => useContext(Ctx)
