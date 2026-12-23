import mongoose from 'mongoose'
import { PARTNER_AVAILABILITY, PARTNER_VERIFICATION } from '../constants/operations.js'

const deliveryPartnerSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    fullName: { type: String, required: true, trim: true, maxlength: 100 },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    address: { type: String, trim: true, default: '', maxlength: 300 },
    serviceAreas: { type: [String], default: [] },
    vehicleType: {
      type: String,
      enum: ['BICYCLE', 'SCOOTER', 'MOTORCYCLE', 'VAN', 'TRUCK'],
      default: 'MOTORCYCLE',
    },
    vehicleNumber: { type: String, trim: true, uppercase: true, default: '', maxlength: 30 },
    verificationStatus: {
      type: String,
      enum: Object.values(PARTNER_VERIFICATION),
      default: PARTNER_VERIFICATION.PENDING,
      index: true,
    },
    availabilityStatus: {
      type: String,
      enum: Object.values(PARTNER_AVAILABILITY),
      default: PARTNER_AVAILABILITY.OFFLINE,
      index: true,
    },
    isActive: { type: Boolean, default: true, index: true },
    rejectionReason: { type: String, trim: true, default: '', maxlength: 300 },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
)

deliveryPartnerSchema.methods.toJSON = function toJSON() {
  const obj = this.toObject({ virtuals: false })
  obj.id = obj._id.toString()
  return obj
}

export const DeliveryPartner = mongoose.model('DeliveryPartner', deliveryPartnerSchema)
