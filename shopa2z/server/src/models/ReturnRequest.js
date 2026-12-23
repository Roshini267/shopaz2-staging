import mongoose from 'mongoose'
import {
  ALL_REFUND_STATUSES,
  ALL_RETURN_STATUSES,
  REFUND_STATUS,
  RETURN_CONDITIONS,
  RETURN_REASONS,
  RETURN_STATUS,
} from '../constants/operations.js'

const returnHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: ALL_RETURN_STATUSES, required: true },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    note: { type: String, default: '', maxlength: 300 },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
)

const returnRequestSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    orderItem: {
      product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
      variant: { type: mongoose.Schema.Types.ObjectId, ref: 'ProductVariant', required: true },
      sku: { type: String, required: true },
      name: { type: String, required: true },
      image: { type: String, default: '' },
      unitPrice: { type: Number, required: true, min: 0 },
      quantity: { type: Number, required: true, min: 1 },
    },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    pickupPartner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    returnReason: { type: String, enum: RETURN_REASONS, required: true },
    description: { type: String, trim: true, default: '', maxlength: 1000 },
    evidenceImages: { type: [String], default: [] },
    returnStatus: {
      type: String,
      enum: ALL_RETURN_STATUSES,
      default: RETURN_STATUS.REQUESTED,
      index: true,
    },
    condition: { type: String, enum: [...RETURN_CONDITIONS, null], default: null },
    restocked: { type: Boolean, default: false },
    requestedAt: { type: Date, default: Date.now },
    reviewedAt: { type: Date, default: null },
    approvedAt: { type: Date, default: null },
    pickedUpAt: { type: Date, default: null },
    receivedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    refundStatus: {
      type: String,
      enum: ALL_REFUND_STATUSES,
      default: REFUND_STATUS.PENDING,
    },
    refundAmount: { type: Number, required: true, min: 0 },
    adminRemarks: { type: String, trim: true, default: '', maxlength: 500 },
    sellerRemarks: { type: String, trim: true, default: '', maxlength: 500 },
    history: { type: [returnHistorySchema], default: [] },
  },
  { timestamps: true, versionKey: false },
)

// Prevent duplicate return requests for the same order item (variant)
returnRequestSchema.index({ order: 1, 'orderItem.variant': 1 }, { unique: true })

returnRequestSchema.methods.toJSON = function toJSON() {
  const obj = this.toObject({ virtuals: false })
  obj.id = obj._id.toString()
  return obj
}

export const ReturnRequest = mongoose.model('ReturnRequest', returnRequestSchema)
