import { emitLiveChange, unwrapList } from './adapters'
import { ApiError, USE_MOCK, call, http } from './apiClient'
import { db, newId, now } from './mockDb'
import { createResource } from './resource'

const adaptCampaign = (c) => ({
  ...c,
  id: c.id ?? c._id,
  title: c.title ?? c.name,
  name: c.title ?? c.name,
  note: c.description ?? c.note ?? '',
  unit: c.unit ?? c.product?.unit ?? 'piece',
  image: c.product?.images?.[0] || c.image || '/assets/images/catalog/cat-bag.webp',
  groupPrice: c.groupPrice ?? c.price ?? 0,
  price: c.regularPrice ?? c.mrp ?? c.price ?? 0,
  mrp: c.regularPrice ?? c.mrp ?? 0,
  target: c.targetParticipants ?? c.target ?? 2,
  participants: c.participantCount ?? c.participants?.length ?? 0,
  joinedQty: Array.isArray(c.participants) ? c.participants.reduce((s, p) => s + (p.quantity ?? 1), 0) : (c.joinedQty ?? 0),
  members: Array.isArray(c.participants) ? c.participants.map((p) => ({ userId: String(p.user?._id ?? p.user), qty: p.quantity ?? 1 })) : (c.members ?? []),
  status: c.status === 'OPEN' ? 'Active' : c.status === 'LOCKED' ? 'Successful' : c.status,
  endsAt: c.expiresAt ?? c.endsAt,
})

const mockCampaigns = createResource('campaigns', 'GRP')
export const campaignService = {
  list: async (params) => {
    if (USE_MOCK) return mockCampaigns.list(params)
    const res = await http('/community', { params })
    return unwrapList(res).map(adaptCampaign)
  },
  join: async (id, userId, qty = 1) => {
    if (!USE_MOCK) {
      const res = await http(`/community/${id}/join`, { method: 'POST', body: { quantity: Number(qty) || 1 } })
      emitLiveChange('campaigns')
      return adaptCampaign(res.deal ?? res)
    }
    return call(() => db.update('campaigns', id, (c) => {
      if (c.status !== 'Active') throw new Error('This group has closed')
      if (c.members.some((m) => m.userId === userId)) throw new Error('You have already joined this group')
      if (qty > c.target - c.joinedQty) throw new Error(`Only ${c.target - c.joinedQty} left in this group`)
      const joinedQty = c.joinedQty + qty
      return { joinedQty, participants: c.participants + 1, members: [...c.members, { userId, qty }], status: joinedQty >= c.target ? 'Successful' : 'Active' }
    }), `/campaigns/${id}/join`, { method: 'POST', body: { qty } })
  },
  leave: async (id, userId) => {
    if (!USE_MOCK) throw new ApiError('Leaving a live group purchase is not supported once confirmed.', 409)
    return call(() => db.update('campaigns', id, (c) => {
      const me = c.members.find((m) => m.userId === userId)
      if (!me) throw new Error('You are not in this group')
      return { joinedQty: c.joinedQty - me.qty, participants: c.participants - 1, members: c.members.filter((m) => m.userId !== userId) }
    }), `/campaigns/${id}/leave`, { method: 'POST' })
  },
}

export const REWARD_OFFERS = [
  { id: 'R50', cost: 100, value: 50, minimum: 299, label: '₹50 off your next order' },
  { id: 'R150', cost: 250, value: 150, minimum: 999, label: '₹150 off orders above ₹999' },
  { id: 'R400', cost: 600, value: 400, minimum: 2499, label: '₹400 off orders above ₹2,499' },
]

const balance = (userId) => db.all('rewards').filter((r) => r.userId === userId).reduce((s, r) => s + r.points, 0)
const mockRewards = createResource('rewards', 'RWD')
export const rewardService = {
  list: async (params) => {
    if (USE_MOCK) return mockRewards.list(params)
    const res = await http('/rewards/me', { params })
    return unwrapList(res).map((r) => ({
      ...r,
      id: r.id ?? r._id,
      label: r.description ?? r.label,
      points: ['REDEEM', 'EXPIRE'].includes(r.type) ? -Math.abs(r.points) : Math.abs(r.points),
      date: r.createdAt ?? r.date,
    }))
  },
  redeem: async (userId, offerId) => {
    const offer = REWARD_OFFERS.find((o) => o.id === offerId)
    if (!offer) throw new ApiError('Selected reward offer not found', 404)
    if (!USE_MOCK) {
      const res = await http('/rewards/redeem', {
        method: 'POST',
        body: { points: offer.cost, description: `Redeemed: ${offer.label}`, referenceId: offer.id },
      })
      emitLiveChange('rewards')
      return { id: res.transaction?.referenceId || offer.id, balance: res.balance, label: offer.label }
    }
    return call(() => {
      if (balance(userId) < offer.cost) throw new Error(`You need ${offer.cost - balance(userId)} more points for this reward`)
      const code = `EZ${Math.random().toString(36).slice(2, 7).toUpperCase()}`
      db.insert('rewards', { id: newId('RWD'), userId, label: `Redeemed: ${offer.label}`, points: -offer.cost, date: now() })
      return db.insert('coupons', { id: code, type: 'flat', value: offer.value, minimum: offer.minimum, label: offer.label, ownerId: userId, used: false })
    }, '/rewards/redeem', { method: 'POST', body: { offerId } })
  },
}

const adaptCoupon = (c) => ({
  ...c,
  id: c.code ?? c.id ?? c._id,
  type: String(c.type || '').toLowerCase(),
  minimum: c.minOrderAmount ?? c.minimum ?? 0,
  label: c.description || c.label || `${c.code} discount`,
})

const mockCoupons = createResource('coupons', 'CPN')
export const couponService = {
  list: async (params) => {
    if (USE_MOCK) return mockCoupons.list(params)
    const res = await http('/coupons/active')
    return unwrapList(res).map(adaptCoupon)
  },
  get: async (id) => {
    if (USE_MOCK) return mockCoupons.get(id)
    const res = await http('/coupons/active')
    return unwrapList(res).map(adaptCoupon).find((c) => c.id === String(id).toUpperCase()) ?? null
  },
  validate: async (code, subtotal) => {
    if (USE_MOCK) return null
    return http('/coupons/validate', { method: 'POST', body: { code, subtotal } })
  },
}
