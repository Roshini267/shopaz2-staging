import { ORDER_FLOW } from '@/data/orders'
import { calcTotals, couponProblem } from '@/utils/pricing'
import { ORDER_STATUS_TO_API, adaptOrder, emitLiveChange, unwrapList } from './adapters'
import { USE_MOCK, call, http } from './apiClient'
import { db, newId, now } from './mockDb'
import { createResource } from './resource'

const resource = createResource('orders', 'A2Z')
const PLATFORM_FEE = 0.05

const notify = (userId, title, body, to) => userId && db.insert('notifications', { id: newId('NTF'), userId, title, body, to, date: now(), read: false })
const restock = (order) => order.items.forEach((i) => db.find('products', i.productId) && db.update('products', i.productId, (p) => ({ stock: p.stock + i.qty })))

const share = (amount, parts) => {
  const total = parts.reduce((a, b) => a + b, 0)
  let left = amount
  return parts.map((p, i) => {
    const v = i === parts.length - 1 ? left : Math.round((amount * p) / total)
    left -= v
    return v
  })
}

const PAYMENT_METHOD_TO_API = {
  UPI: 'DEMO_UPI',
  'Debit card': 'DEMO_CARD',
  'Credit card': 'DEMO_CARD',
  'Net banking': 'DEMO_NETBANKING',
  Wallet: 'DEMO_WALLET',
  COD: 'DEMO_COD',
}

export const orderService = {
  list: async (params) => {
    if (USE_MOCK) return resource.list(params)
    const res = await http('/orders', { params })
    return unwrapList(res).map(adaptOrder)
  },
  get: async (id) => {
    if (USE_MOCK) return resource.get(id)
    const res = await http(`/orders/${id}`)
    return adaptOrder(res.order ?? res)
  },
  update: async (id, body) => {
    if (USE_MOCK) return resource.update(id, body)
    const res = await http(`/orders/${id}/status`, { method: 'PATCH', body })
    emitLiveChange('orders')
    return adaptOrder(res.order ?? res)
  },
  remove: resource.remove,

  place: async ({ user, lines, address, deliveryOption, couponId, method, idempotencyKey }) => {
    if (!USE_MOCK) {
      const paymentMethod = PAYMENT_METHOD_TO_API[method] ?? (String(method || '').toUpperCase().startsWith('DEMO_') ? method.toUpperCase() : 'DEMO_UPI')
      const res = await http('/orders', {
        method: 'POST',
        headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
        body: {
          deliveryAddress: address,
          paymentMethod,
          ...(couponId ? { couponCode: String(couponId).trim().toUpperCase() } : {}),
          items: lines.map((l) => ({
            productId: l.productId ?? l.id,
            variantId: l.variantId,
            quantity: l.qty ?? l.quantity ?? 1,
          })),
        },
      })
      emitLiveChange('orders', 'products', 'cart')
      return (res.orders ?? []).map(adaptOrder)
    }

    return call(() => {
      const items = lines.map(({ id, qty }) => {
        const p = db.find('products', id)
        if (!p || p.status !== 'Live') throw new Error('An item in your cart is no longer available. Remove it and try again.')
        if (p.stock < qty) throw new Error(p.stock ? `Only ${p.stock} left of ${p.name}. Update the quantity in your cart.` : `${p.name} is out of stock. Remove it from your cart.`)
        return { ...p, qty }
      })
      const coupon = couponId ? db.find('coupons', couponId) : null
      if (coupon) {
        const problem = couponProblem(coupon, items)
        if (problem) throw new Error(problem)
      }
      const totals = calcTotals(items, coupon, deliveryOption)
      const groups = Object.values(Object.groupBy ? Object.groupBy(items, (i) => i.sellerId) : items.reduce((g, i) => ({ ...g, [i.sellerId]: [...(g[i.sellerId] ?? []), i] }), {}))
      const subs = groups.map((g) => g.reduce((s, i) => s + i.price * i.qty, 0))
      const discounts = share(totals.discount, subs)
      const deliveries = share(totals.delivery, subs)
      const at = now()
      const groupId = newId('GRP')
      const created = groups.map((g, i) => {
        const order = {
          id: `${newId('A2Z')}${i}`, groupId, customerId: user.id, customerName: user.name, sellerId: g[0].sellerId, sellerName: g[0].sellerName, date: at,
          items: g.map((p) => ({ productId: p.id, name: p.name, image: p.image, price: p.price, mrp: p.mrp, unit: p.unit, kind: p.kind, qty: p.qty })),
          subtotal: subs[i], delivery: deliveries[i], discount: discounts[i], total: subs[i] + deliveries[i] - discounts[i], deliveryOption, coupon: coupon?.id,
          payment: { method, status: 'Paid', ref: newId('DEMO') }, address, status: 'Placed', history: [{ status: 'Placed', at }], deliveryPartnerId: null,
        }
        db.insert('orders', order)
        notify(order.sellerId, `New order ${order.id}`, order.items.map((x) => x.name).join(', '), g[0].kind === 'produce' ? '/farmer/orders' : '/seller/orders')
        return order
      })
      items.forEach((i) => db.update('products', i.id, (p) => ({ stock: p.stock - i.qty })))
      if (coupon?.ownerId) db.update('coupons', coupon.id, { used: true })
      return created
    }, '/orders', { method: 'POST' })
  },

  setStatus: async (id, status) => {
    if (!USE_MOCK) {
      const apiStatus = ORDER_STATUS_TO_API[status] ?? status
      const res = apiStatus === 'CANCELLED'
        ? await http(`/orders/${id}/cancel`, { method: 'POST', body: {} })
        : await http(`/orders/${id}/status`, { method: 'PATCH', body: { status: apiStatus } })
      emitLiveChange('orders', 'products')
      return adaptOrder(res.order ?? res)
    }

    return call(() => {
      const before = db.find('orders', id)
      if (!before) throw new Error('This order no longer exists')
      if (['Delivered', 'Cancelled'].includes(before.status)) throw new Error(`This order is already ${before.status.toLowerCase()}`)
      if (status === 'Cancelled' && ORDER_FLOW.indexOf(before.status) >= 2) throw new Error('This order has shipped, so it can no longer be cancelled')
      const order = db.update('orders', id, (o) => ({
        status,
        history: [...o.history, { status, at: now() }],
        deliveryPartnerId: ORDER_FLOW.indexOf(status) >= 2 ? o.deliveryPartnerId ?? 'USR-4' : o.deliveryPartnerId,
        payment: status === 'Cancelled' ? { ...o.payment, status: 'Refunded' } : o.payment,
      }))
      notify(order.customerId, `Order ${order.id}: ${status.toLowerCase()}`, order.items.map((x) => x.name).join(', '), `/orders/${order.id}/track`)
      if (status === 'Cancelled') restock(order)
      if (status === 'Delivered') {
        const farmer = order.items[0].kind === 'produce'
        const fee = farmer ? 0 : Math.round(order.subtotal * PLATFORM_FEE)
        db.insert('settlements', { id: newId('SET'), orderId: order.id, payeeId: order.sellerId, payeeName: order.sellerName, payeeRole: farmer ? 'farmer' : 'seller', gross: order.subtotal, fee, amount: order.subtotal - fee, date: now(), status: 'Pending' })
        const points = Math.floor(order.subtotal / 100)
        if (points) db.insert('rewards', { id: newId('RWD'), userId: order.customerId, label: `Order delivered: ${order.items[0].name}`, points, date: now() })
      }
      return order
    }, `/orders/${id}/status`, { method: 'PATCH', body: { status } })
  },
}

const mockSettlements = createResource('settlements', 'SET')
export const settlementService = {
  ...mockSettlements,
  list: async (params) => {
    if (USE_MOCK) return mockSettlements.list(params)
    const res = await http('/admin/payouts', { params })
    return unwrapList(res)
  },
}
