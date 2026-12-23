import mongoose from 'mongoose'
import { BANNER_PLACEMENTS } from '../constants/governance.js'

const bannerSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, trim: true, default: '', maxlength: 500 },
    image: { type: String, required: true, trim: true },
    targetUrl: { type: String, trim: true, default: '/' },
    placement: { type: String, enum: BANNER_PLACEMENTS, default: 'HERO', index: true },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    isActive: { type: Boolean, default: true, index: true },
    displayOrder: { type: Number, default: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true, versionKey: false },
)

bannerSchema.index({ placement: 1, isActive: 1, displayOrder: 1 })

bannerSchema.pre('validate', function checkDates() {
  if (this.startDate && this.endDate && this.endDate <= this.startDate) {
    this.invalidate('endDate', 'Banner endDate must be after startDate')
  }
})

bannerSchema.methods.toJSON = function toJSON() {
  const obj = this.toObject({ virtuals: false })
  obj.id = obj._id.toString()
  return obj
}

export const Banner = mongoose.model('Banner', bannerSchema)
