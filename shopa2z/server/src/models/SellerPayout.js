import mongoose from 'mongoose'
import { ALL_PAYOUT_STATUSES, PAYOUT_STATUS } from '../constants/governance.js'

const payoutHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: ALL_PAYOUT_STATUSES, required: true },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    note: { type: String, default: '', maxlength: 300 },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
)

const sellerPayoutSchema = new mongoose.Schema(
  {
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    orderReferences: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true }],
    grossAmount: { type: Number, required: true, min: 0 },
    commissionAmount: { type: Number, required: true, min: 0 },
    adjustments: { type: Number, default: 0 },
    netPayable: { type: Number, required: true, min: 0 },
    payoutStatus: {
      type: String,
      enum: ALL_PAYOUT_STATUSES,
      default: PAYOUT_STATUS.PENDING,
      index: true,
    },
    idempotencyKey: { type: String, trim: true, default: undefined },
    transactionReference: { type: String, trim: true, default: '' },
    isDemoPayout: { type: Boolean, default: true },
    notes: { type: String, trim: true, default: '', maxlength: 500 },
    processedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    processedAt: { type: Date, default: null },
    history: { type: [payoutHistorySchema], default: [] },
  },
  { timestamps: true, versionKey: false },
)

sellerPayoutSchema.index(
  { seller: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } },
)

sellerPayoutSchema.methods.toJSON = function toJSON() {
  const obj = this.toObject({ virtuals: false })
  obj.id = obj._id.toString()
  return obj
}

export const SellerPayout = mongoose.model('SellerPayout', sellerPayoutSchema)
