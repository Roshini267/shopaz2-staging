import mongoose from 'mongoose'
import { COMMISSION_TYPES } from '../constants/governance.js'

const commissionRuleSchema = new mongoose.Schema(
  {
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null, index: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null, index: true },
    commissionType: {
      type: String,
      enum: Object.values(COMMISSION_TYPES),
      default: COMMISSION_TYPES.PERCENTAGE,
      required: true,
    },
    commissionValue: { type: Number, required: true, min: 0 },
    effectiveFrom: { type: Date, default: Date.now },
    effectiveUntil: { type: Date, default: null },
    isActive: { type: Boolean, default: true, index: true },
    notes: { type: String, trim: true, default: '', maxlength: 300 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true, versionKey: false },
)

commissionRuleSchema.pre('validate', function validateCommission() {
  if (this.commissionType === COMMISSION_TYPES.PERCENTAGE && this.commissionValue > 100) {
    this.invalidate('commissionValue', 'Percentage commission cannot exceed 100%')
  }
  if (this.effectiveUntil && this.effectiveFrom && this.effectiveUntil <= this.effectiveFrom) {
    this.invalidate('effectiveUntil', 'effectiveUntil must be after effectiveFrom')
  }
})

commissionRuleSchema.methods.toJSON = function toJSON() {
  const obj = this.toObject({ virtuals: false })
  obj.id = obj._id.toString()
  return obj
}

export const CommissionRule = mongoose.model('CommissionRule', commissionRuleSchema)
