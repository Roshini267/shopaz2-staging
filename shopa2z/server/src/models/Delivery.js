import mongoose from 'mongoose'
import { ALL_DELIVERY_STATUSES, DELIVERY_STATUS } from '../constants/operations.js'

const addressSnapshotSchema = new mongoose.Schema(
  {
    label: { type: String, default: '' },
    name: { type: String, default: '' },
    phone: { type: String, default: '' },
    line: { type: String, default: '' },
    city: { type: String, default: '' },
    state: { type: String, default: '' },
    pincode: { type: String, default: '' },
  },
  { _id: false },
)

const deliveryHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: ALL_DELIVERY_STATUSES, required: true },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    note: { type: String, default: '', maxlength: 300 },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
)

const deliverySchema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      unique: true,
      index: true,
    },
    deliveryPartner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    pickupAddress: { type: addressSnapshotSchema, default: () => ({}) },
    deliveryAddress: { type: addressSnapshotSchema, required: true },
    deliveryStatus: {
      type: String,
      enum: ALL_DELIVERY_STATUSES,
      default: DELIVERY_STATUS.PENDING_ASSIGNMENT,
      index: true,
    },
    assignedAt: { type: Date, default: null },
    acceptedAt: { type: Date, default: null },
    pickedUpAt: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
    estimatedDelivery: { type: Date, default: null },
    deliveryAttempts: { type: Number, default: 0, min: 0 },
    // Delivery OTP security fields — never returned in normal API responses
    otpHash: { type: String, select: false, default: null },
    otpExpiresAt: { type: Date, select: false, default: null },
    otpAttempts: { type: Number, select: false, default: 0, min: 0 },
    otpVerifiedAt: { type: Date, default: null },
    history: { type: [deliveryHistorySchema], default: [] },
  },
  { timestamps: true, versionKey: false },
)

deliverySchema.index({ deliveryPartner: 1, deliveryStatus: 1 })

deliverySchema.methods.toJSON = function toJSON() {
  const obj = this.toObject({ virtuals: false })
  delete obj.otpHash
  delete obj.otpExpiresAt
  delete obj.otpAttempts
  obj.id = obj._id.toString()
  return obj
}

export const Delivery = mongoose.model('Delivery', deliverySchema)
