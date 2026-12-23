/**
 * Canonical API <-> Frontend UI shape adapters + lightweight live-query event bus.
 * Keeps every existing ShopA2Z page, card, table, and dashboard working without
 * any UI redesign when switching VITE_USE_MOCK=false.
 */
const liveListeners = new Set()

export function emitLiveChange(...collections) {
  for (const name of collections) {
    liveListeners.forEach((fn) => fn(name))
  }
}

export function subscribeLive(fn) {
  liveListeners.add(fn)
  return () => liveListeners.delete(fn)
}

export const ROLE_FROM_API = {
  CUSTOMER: 'customer',
  SELLER: 'seller',
  DELIVERY_PARTNER: 'delivery',
  ADMIN: 'admin',
  FARMER: 'farmer',
  SUPER_ADMIN: 'superadmin',
}

export const STATUS_FROM_API = {
  ACTIVE: 'Active',
  PENDING_VERIFICATION: 'Pending',
  SUSPENDED: 'Suspended',
  DEACTIVATED: 'Deactivated',
}

export const APPROVAL_FROM_API = {
  APPROVED: 'Live',
  PENDING: 'Pending',
  REJECTED: 'Rejected',
}

export const ORDER_STATUS_FROM_API = {
  PENDING: 'Placed',
  CONFIRMED: 'Placed',
  PROCESSING: 'Packed',
  PACKED: 'Packed',
  SHIPPED: 'Shipped',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
  RETURN_REQUESTED: 'Delivered',
  RETURNED: 'Cancelled',
}

export const ORDER_STATUS_TO_API = {
  Placed: 'CONFIRMED',
  Packed: 'PACKED',
  Shipped: 'SHIPPED',
  'Out for delivery': 'OUT_FOR_DELIVERY',
  Delivered: 'DELIVERED',
  Cancelled: 'CANCELLED',
}

export function adaptUser(u) {
  if (!u) return null
  return {
    ...u,
    id: u.id ?? u._id,
    name: u.name ?? u.fullName ?? '',
    role: ROLE_FROM_API[u.role] ?? u.role,
    status: STATUS_FROM_API[u.accountStatus] ?? u.status ?? u.accountStatus,
    joined: u.joined ?? u.createdAt,
  }
}

export function adaptProduct(p) {
  if (!p) return null
  const variants = Array.isArray(p.variants) ? p.variants : []
  const stock = variants.length
    ? variants.reduce((sum, v) => sum + Math.max(0, (v.stockQuantity ?? 0) - (v.reservedQuantity ?? 0)), 0)
    : (p.stock ?? 0)
  const effectivePrice = p.discountPrice !== null && p.discountPrice !== undefined ? p.discountPrice : (p.basePrice ?? p.price ?? 0)
  const status = !p.isActive ? 'Paused' : (APPROVAL_FROM_API[p.approvalStatus] ?? p.status ?? 'Pending')
  const categorySlug = typeof p.category === 'object' ? (p.category?.slug ?? p.category?.id ?? '') : (p.category ?? '')
  const sellerObj = typeof p.seller === 'object' ? p.seller : null

  return {
    ...p,
    id: p.id ?? p._id,
    category: categorySlug,
    price: effectivePrice,
    mrp: p.basePrice ?? p.mrp ?? effectivePrice,
    stock,
    image: p.images?.[0] || p.image || '/assets/images/catalog/cat-bag.webp',
    images: Array.isArray(p.images) ? p.images : [],
    specs: p.specifications ?? p.specs ?? {},
    sellerId: sellerObj ? (sellerObj.id ?? sellerObj._id) : (p.sellerId ?? p.seller),
    sellerName: sellerObj ? (sellerObj.business ?? sellerObj.fullName ?? 'Seller') : (p.sellerName ?? 'Seller'),
    status,
    rating: p.rating ?? 0,
    reviews: p.reviewsCount ?? p.reviews ?? 0,
    variants,
  }
}

export function adaptOrder(o) {
  if (!o) return null
  const custObj = typeof o.customer === 'object' ? o.customer : null
  const sellObj = typeof o.seller === 'object' ? o.seller : null
  const dpObj = typeof o.deliveryPartner === 'object' ? o.deliveryPartner : null

  return {
    ...o,
    id: o.id ?? o._id,
    date: o.createdAt ?? o.date,
    customerId: custObj ? (custObj.id ?? custObj._id) : (o.customerId ?? o.customer),
    customerName: custObj ? custObj.fullName : (o.customerName ?? 'Customer'),
    sellerId: sellObj ? (sellObj.id ?? sellObj._id) : (o.sellerId ?? o.seller),
    sellerName: sellObj ? (sellObj.business ?? sellObj.fullName) : (o.sellerName ?? 'Seller'),
    deliveryPartnerId: dpObj ? (dpObj.id ?? dpObj._id) : (o.deliveryPartnerId ?? o.deliveryPartner ?? null),
    items: (o.items ?? []).map((i) => ({
      productId: typeof i.product === 'object' ? (i.product?.id ?? i.product?._id) : (i.productId ?? i.product),
      variantId: typeof i.variant === 'object' ? (i.variant?.id ?? i.variant?._id) : (i.variantId ?? i.variant),
      sku: i.sku,
      name: i.name,
      image: i.image || '/assets/images/catalog/cat-bag.webp',
      price: i.unitPrice ?? i.price ?? 0,
      mrp: i.mrp ?? i.unitPrice ?? i.price ?? 0,
      qty: i.quantity ?? i.qty ?? 1,
      unit: i.unit ?? 'piece',
      kind: i.kind ?? 'product',
    })),
    subtotal: o.subtotal ?? 0,
    delivery: o.deliveryCharge ?? o.delivery ?? 0,
    discount: o.discount ?? 0,
    total: o.totalAmount ?? o.total ?? 0,
    payment: {
      method: o.paymentMethod ?? o.payment?.method ?? 'DEMO_UPI',
      status: o.paymentStatus === 'DEMO_PAID' ? 'Paid' : (o.paymentStatus ?? o.payment?.status ?? 'Pending'),
      ref: o.paymentRef ?? o.payment?.ref ?? '',
    },
    address: o.deliveryAddress ?? o.address ?? {},
    status: ORDER_STATUS_FROM_API[o.orderStatus] ?? o.status ?? o.orderStatus,
    history: (o.statusHistory ?? o.history ?? []).map((h) => ({
      status: ORDER_STATUS_FROM_API[h.status] ?? h.status,
      at: h.at,
    })),
  }
}

export function adaptNotification(n) {
  if (!n) return null
  return {
    ...n,
    id: n.id ?? n._id,
    body: n.message ?? n.body ?? '',
    to: n.link || n.to || '/account',
    read: Boolean(n.isRead ?? n.read),
    date: n.createdAt ?? n.date,
  }
}

export function adaptReturn(r) {
  if (!r) return null
  return {
    ...r,
    id: r.id ?? r._id,
    orderId: typeof r.order === 'object' ? (r.order?.orderNumber ?? r.order?._id) : (r.orderId ?? r.order),
    productName: r.orderItem?.name ?? r.productName ?? 'Item',
    image: r.orderItem?.image ?? r.image ?? '/assets/images/catalog/cat-bag.webp',
    amount: r.refundAmount ?? r.amount ?? 0,
    reason: r.returnReason ?? r.reason ?? '',
    details: r.description ?? r.details ?? '',
    images: r.evidenceImages ?? r.images ?? [],
    status: r.returnStatus ?? r.status,
    date: r.requestedAt ?? r.createdAt ?? r.date,
  }
}

export const unwrapList = (res) => (Array.isArray(res) ? res : (res?.items ?? []))
