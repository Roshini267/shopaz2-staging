import mongoose from 'mongoose'

const reviewSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: { validator: Number.isInteger, message: 'Rating must be a whole number between 1 and 5' },
    },
    title: { type: String, trim: true, default: '', maxlength: 120 },
    comment: { type: String, trim: true, default: '', maxlength: 1500 },
    isVerifiedPurchase: { type: Boolean, default: false },
  },
  { timestamps: true, versionKey: false },
)

reviewSchema.index({ product: 1, user: 1 }, { unique: true })
reviewSchema.index({ product: 1, createdAt: -1 })

reviewSchema.methods.toJSON = function toJSON() {
  const obj = this.toObject({ virtuals: false })
  obj.id = obj._id.toString()
  return obj
}

export const Review = mongoose.model('Review', reviewSchema)
