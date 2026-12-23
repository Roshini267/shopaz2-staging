import {
  APPROVAL_STATUS,
  FREE_DELIVERY_THRESHOLD,
  STANDARD_DELIVERY_CHARGE,
} from '../constants/commerce.js'
import { Cart } from '../models/Cart.js'
import { Product } from '../models/Product.js'
import { ProductVariant } from '../models/ProductVariant.js'
import { ApiError } from '../utils/ApiError.js'
import { ensureObjectId } from '../utils/slug.js'

const effectivePrice = (variant) =>
  variant.discountPrice !== null && variant.discountPrice !== undefined
    ? variant.discountPrice
    : variant.price

export async function getCart(userId) {
  const cart = await Cart.findOne({ user: userId })
    .populate({
      path: 'items.product',
      select: 'name slug brand images isActive approvalStatus seller unit kind',
    })
    .populate({
      path: 'items.variant',
      select: 'sku attributes price discountPrice stockQuantity reservedQuantity isActive',
    })

  if (!cart || !cart.items.length) {
    return {
      items: [],
      subtotal: 0,
      deliveryCharge: 0,
      totalAmount: 0,
      itemCount: 0,
      hasUnavailableItems: false,
    }
  }

  let subtotal = 0
  let hasUnavailableItems = false

  const items = cart.items
    .filter((entry) => entry.product && entry.variant)
    .map((entry) => {
      const p = entry.product
      const v = entry.variant
      const availableStock = Math.max(0, (v.stockQuantity || 0) - (v.reservedQuantity || 0))
      const unitPrice = effectivePrice(v)
      const isAvailable =
        p.isActive &&
        p.approvalStatus === APPROVAL_STATUS.APPROVED &&
        v.isActive &&
        availableStock >= entry.quantity
      if (!isAvailable) hasUnavailableItems = true

      const lineTotal = unitPrice * entry.quantity
      subtotal += lineTotal

      return {
        productId: p._id.toString(),
        variantId: v._id.toString(),
        sku: v.sku,
        name: p.name,
        slug: p.slug,
        image: p.images?.[0] || '',
        sellerId: p.seller.toString(),
        attributes: v.attributes || {},
        unitPrice,
        mrp: v.price,
        quantity: entry.quantity,
        availableStock,
        lineTotal,
        isAvailable,
      }
    })

  const deliveryCharge = items.length ? (subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_CHARGE) : 0
  return {
    items,
    subtotal,
    deliveryCharge,
    totalAmount: subtotal + deliveryCharge,
    itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
    hasUnavailableItems,
  }
}

export async function addCartItem(userId, { productId, variantId, quantity = 1 }) {
  const pid = ensureObjectId(productId, 'productId')
  const vid = ensureObjectId(variantId, 'variantId')
  const qty = Number(quantity)
  if (!Number.isInteger(qty) || qty < 1) {
    throw new ApiError(400, 'Quantity must be a positive whole number')
  }

  const [product, variant] = await Promise.all([
    Product.findById(pid),
    ProductVariant.findOne({ _id: vid, product: pid }),
  ])

  if (!product || !product.isActive || product.approvalStatus !== APPROVAL_STATUS.APPROVED) {
    throw new ApiError(404, 'Product is not available for purchase')
  }
  if (!variant || !variant.isActive) {
    throw new ApiError(404, 'Product variant is not available')
  }

  const available = Math.max(0, variant.stockQuantity - variant.reservedQuantity)
  const cart = (await Cart.findOne({ user: userId })) || new Cart({ user: userId, items: [] })
  const existing = cart.items.find((i) => i.variant.toString() === vid.toString())
  const nextQty = (existing ? existing.quantity : 0) + qty

  if (nextQty > available) {
    throw new ApiError(
      409,
      available > 0 ? `Only ${available} available in stock` : 'This variant is out of stock',
    )
  }

  if (existing) existing.quantity = nextQty
  else cart.items.push({ product: pid, variant: vid, quantity: qty })

  await cart.save()
  return getCart(userId)
}

export async function updateCartItemQty(userId, variantId, quantity) {
  const vid = ensureObjectId(variantId, 'variantId')
  const qty = Number(quantity)
  if (!Number.isInteger(qty)) throw new ApiError(400, 'Quantity must be a whole number')

  const cart = await Cart.findOne({ user: userId })
  if (!cart) throw new ApiError(404, 'Cart not found')

  const idx = cart.items.findIndex((i) => i.variant.toString() === vid.toString())
  if (idx === -1) throw new ApiError(404, 'Item not found in cart')

  if (qty <= 0) {
    cart.items.splice(idx, 1)
    await cart.save()
    return getCart(userId)
  }

  const variant = await ProductVariant.findById(vid)
  if (!variant || !variant.isActive) throw new ApiError(404, 'Variant is no longer available')
  const available = Math.max(0, variant.stockQuantity - variant.reservedQuantity)
  if (qty > available) {
    throw new ApiError(409, `Only ${available} available in stock`)
  }

  cart.items[idx].quantity = qty
  await cart.save()
  return getCart(userId)
}

export async function removeCartItem(userId, variantId) {
  const vid = ensureObjectId(variantId, 'variantId')
  await Cart.findOneAndUpdate(
    { user: userId },
    { $pull: { items: { variant: vid } } },
  )
  return getCart(userId)
}

export async function clearCart(userId) {
  await Cart.findOneAndUpdate({ user: userId }, { $set: { items: [] } })
  return getCart(userId)
}
