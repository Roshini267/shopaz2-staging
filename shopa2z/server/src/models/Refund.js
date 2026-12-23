import mongoose from 'mongoose'
import { ALL_REFUND_STATUSES, REFUND_STATUS } from '../constants/operations.js'

const refundSchema = new mongoose.Schema(
  {
    returnRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ReturnRequest',
      required: true,
      unique: true,
      index: true,
    },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    amount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ALL_REFUND_STATUSES,
      default: REFUND_STATUS.PENDING,
      index: true,
    },
    method: { type: String, default: 'DEMO_REFUND' },
    referenceId: { type: String, default: '' },
    isDemoRefund: { type: Boolean, default: true },
    notes: { type: String, trim: true, default: '', maxlength: 500 },
    processedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    processedAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
)

refundSchema.methods.toJSON = function toJSON() {
  const obj = this.toObject({ virtuals: false })
  obj.id = obj._id.toString()
  return obj
}

export const Refund = mongoose.model('Refund', refundSchema)
