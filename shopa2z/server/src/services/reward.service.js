import { RewardTransaction } from '../models/RewardTransaction.js'
import { ApiError } from '../utils/ApiError.js'
import { ensureObjectId, paginatedMeta, parsePagination } from '../utils/slug.js'

export async function getUserBalance(userId) {
  const uid = ensureObjectId(userId, 'userId')
  const rows = await RewardTransaction.aggregate([
    { $match: { user: uid } },
    {
      $group: {
        _id: '$user',
        earned: {
          $sum: {
            $cond: [{ $in: ['$type', ['EARN', 'ADJUST']] }, '$points', 0],
          },
        },
        spent: {
          $sum: {
            $cond: [{ $in: ['$type', ['REDEEM', 'EXPIRE']] }, '$points', 0],
          },
        },
      },
    },
  ])
  if (!rows.length) return 0
  return Math.max(0, rows[0].earned - rows[0].spent)
}

export async function getMyRewards(userId, query = {}) {
  const uid = ensureObjectId(userId, 'userId')
  const { page, limit, skip } = parsePagination(query)
  const [balance, items, total] = await Promise.all([
    getUserBalance(uid),
    RewardTransaction.find({ user: uid }).sort({ createdAt: -1 }).skip(skip).limit(limit),
    RewardTransaction.countDocuments({ user: uid }),
  ])
  return {
    balance,
    items: items.map((r) => r.toJSON()),
    pagination: paginatedMeta(total, page, limit),
  }
}

export async function earnOrAdjustRewards({ userId, type = 'EARN', points, description, referenceId = '' }) {
  const uid = ensureObjectId(userId, 'userId')
  const pts = Math.floor(Number(points))
  if (!['EARN', 'ADJUST'].includes(type)) throw new ApiError(400, 'Type must be EARN or ADJUST')
  if (!Number.isInteger(pts) || pts < 1) throw new ApiError(400, 'Points must be a positive whole number')
  const current = await getUserBalance(uid)
  const tx = await RewardTransaction.create({
    user: uid,
    type,
    points: pts,
    description: String(description || 'ShopEZ Reward').trim().slice(0, 240),
    referenceId: String(referenceId || '').slice(0, 100),
    balanceAfter: current + pts,
  })
  return { transaction: tx.toJSON(), balance: current + pts }
}

export async function redeemRewards(userId, body) {
  const uid = ensureObjectId(userId, 'userId')
  const pts = Math.floor(Number(body?.points))
  if (!Number.isInteger(pts) || pts < 1) throw new ApiError(400, 'Points to redeem must be a positive whole number')

  const current = await getUserBalance(uid)
  if (pts > current) {
    throw new ApiError(400, `Insufficient reward points. Available balance: ${current}`)
  }

  const tx = await RewardTransaction.create({
    user: uid,
    type: 'REDEEM',
    points: pts,
    description: String(body?.description || 'Reward redemption').trim().slice(0, 240),
    referenceId: String(body?.referenceId || '').slice(0, 100),
    balanceAfter: current - pts,
  })
  return { transaction: tx.toJSON(), balance: current - pts }
}
