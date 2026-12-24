import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useStored } from '@/hooks/useStored'
import { useQuery } from '@/hooks/useQuery'
import { productService } from '@/services'
import { subscribeLive } from '@/services/adapters'
import { USE_MOCK } from '@/services/apiClient'
import { cartApi, wishlistApi } from '@/services/commerceService'
import { useAuth } from './AuthContext'
import { useToast } from './ToastContext'

const Ctx = createContext(null)

/** Cart, wishlist, delivery location and recent searches. Cart rows hold only id/variantId and qty; prices always come from the catalogue/backend. */
export function ShopProvider({ children }) {
  const toast = useToast()
  const { user, ready: authReady } = useAuth()
  const [cart, setCart] = useStored('shopa2z:cart', [])
  const [wishlist, setWishlist] = useStored('shopa2z:wishlist', [])
  const [place, setPlace] = useStored('shopa2z:place', { city: 'Kuppam, AP', pincode: '517425' })
  const [recent, setRecent] = useStored('shopa2z:recent', [])
  const [couponId, setCouponId] = useStored('shopa2z:coupon', null)
  const [checkout, setCheckout] = useState(null)
  const [cartLoading, setCartLoading] = useState(false)
  const [cartError, setCartError] = useState(null)
  const prevUserIdRef = useRef(undefined)
  const { data: products, loading, error, reload } = useQuery(() => productService.list({ limit: 100 }), [], ['products'])

  const hydrateFromServer = useCallback(async () => {
    if (USE_MOCK || !user?.id) return
    setCartLoading(true)
    setCartError(null)
    try {
      const [serverCart, serverWishlist] = await Promise.all([
        cartApi.get(),
        wishlistApi.get(),
      ])
      const nextCart = Array.isArray(serverCart?.items)
        ? serverCart.items.map((i) => ({ id: i.productId, variantId: i.variantId, qty: i.quantity }))
        : []
      const nextWish = Array.isArray(serverWishlist?.products)
        ? serverWishlist.products.map((p) => p.id ?? p._id).filter(Boolean)
        : []
      setCart(nextCart)
      setWishlist(nextWish)
    } catch (err) {
      setCartError(err?.message || 'Could not sync your cart and wishlist from the server.')
    } finally {
      setCartLoading(false)
    }
  }, [user?.id, setCart, setWishlist])

  // Hydrate server cart & wishlist on login/refresh; clear stale account state on logout or account switch.
  useEffect(() => {
    if (USE_MOCK || !authReady) return undefined
    const currId = user?.id ?? null
    const prevId = prevUserIdRef.current
    prevUserIdRef.current = currId

    if (prevId && prevId !== currId) {
      // Logout or account switch: never carry previous user's cart, wishlist, or coupon across accounts.
      setCart([])
      setWishlist([])
      setCouponId(null)
      setCheckout(null)
      setCartError(null)
    }
    if (currId) {
      hydrateFromServer()
    }
    return undefined
  }, [user?.id, authReady, hydrateFromServer, setCart, setWishlist, setCouponId])

  // Re-sync cart/wishlist whenever a live mutation event fires (e.g., after order placement clears cart).
  useEffect(() => {
    if (USE_MOCK || !user?.id) return undefined
    return subscribeLive((name) => {
      if (name === 'cart' || name === 'wishlist') {
        hydrateFromServer()
      }
    })
  }, [user?.id, hydrateFromServer])

  const value = useMemo(() => {
    const byId = new Map((products ?? []).map((p) => [p.id, p]))
    const items = cart.map((c) => byId.has(c.id) && { ...byId.get(c.id), variantId: c.variantId ?? byId.get(c.id)?.variants?.[0]?.id, qty: c.qty }).filter(Boolean)
    const usable = (i) => i.status === 'Live' && i.stock >= i.qty
    const primaryVariantId = (product, fallback) => fallback ?? product?.variantId ?? product?.variants?.[0]?.id ?? product?.variants?.[0]?._id ?? null
    const syncCartError = (e) => {
      setCartError(e?.message || 'Could not sync cart with server')
      toast.error(e?.message || 'Could not sync cart with server')
    }

    const add = (product, qty = 1, quiet) => {
      const have = cart.find((c) => c.id === product.id)?.qty ?? 0
      if (have + qty > product.stock) {
        toast.error(product.stock ? `Only ${product.stock} in stock${have ? `, and ${have} already in your cart` : ''}` : `${product.name} is out of stock`)
        return false
      }
      const variantId = primaryVariantId(product)
      setCart((c) => (have ? c.map((x) => (x.id === product.id ? { ...x, qty: x.qty + qty, variantId: variantId ?? x.variantId } : x)) : [...c, { id: product.id, variantId, qty }]))
      if (!USE_MOCK && user && variantId) {
        cartApi.addItem({ productId: product.id, variantId, quantity: qty }).catch((e) => {
          syncCartError(e)
          hydrateFromServer()
        })
      }
      if (!quiet) toast.success(`${product.name} added to cart`, { label: 'View cart', to: '/cart' })
      return true
    }
    const remove = (id) => {
      const product = byId.get(id)
      const row = cart.find((x) => x.id === id)
      setCart((c) => c.filter((x) => x.id !== id))
      if (!USE_MOCK && user) {
        const variantId = primaryVariantId(product, row?.variantId)
        if (variantId) {
          cartApi.removeItem(variantId).catch((e) => {
            syncCartError(e)
            hydrateFromServer()
          })
        }
      }
    }
    return {
      products: products ?? [], loading: loading && !products, error, reload,
      cartLoading, cartError, syncCart: hydrateFromServer,
      items, count: cart.length, blocked: items.some((i) => !usable(i)),
      add, remove,
      clear: () => {
        setCart([])
        setCouponId(null)
        if (!USE_MOCK && user) cartApi.clear().catch(syncCartError)
      },
      setQty: (id, qty) => {
        const product = byId.get(id)
        const row = cart.find((x) => x.id === id)
        const stock = product?.stock ?? 0
        if (qty > stock) return toast.error(`Only ${stock} in stock`)
        if (qty < 1) return remove(id)
        setCart((c) => c.map((x) => (x.id === id ? { ...x, qty } : x)))
        if (!USE_MOCK && user) {
          const variantId = primaryVariantId(product, row?.variantId)
          if (variantId) {
            cartApi.updateQty(variantId, qty).catch((e) => {
              syncCartError(e)
              hydrateFromServer()
            })
          }
        }
      },
      wishlist, wished: (id) => wishlist.includes(id),
      toggleWish: (p) => {
        const on = wishlist.includes(p.id)
        setWishlist((w) => (on ? w.filter((x) => x !== p.id) : [p.id, ...w]))
        if (!USE_MOCK && user) {
          const req = on ? wishlistApi.remove(p.id) : wishlistApi.add(p.id)
          req.catch((e) => {
            toast.error(e?.message || 'Could not sync wishlist with server')
            hydrateFromServer()
          })
        }
        toast.success(on ? 'Removed from wishlist' : 'Saved to wishlist', on ? undefined : { label: 'View', to: '/wishlist' })
      },
      place, setPlace, recent,
      addRecent: (q) => setRecent((r) => [q, ...r.filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, 6)),
      clearRecent: () => setRecent([]),
      couponId, setCouponId, checkout, setCheckout,
    }
  }, [products, loading, error, reload, cartLoading, cartError, hydrateFromServer, cart, wishlist, place, recent, couponId, checkout, user, toast, setCart, setWishlist, setPlace, setRecent, setCouponId])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
export const useShop = () => useContext(Ctx)
