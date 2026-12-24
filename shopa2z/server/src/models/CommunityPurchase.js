import mongoose from 'mongoose'

export const COMMUNITY_STATUSES = Object.freeze(['OPEN', 'LOCKED', 'COMPLETED', 'CANCELLED'])

const participantSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    quantity: {
      type: Number,
      default: 1,
      min: 1,
      validate: { validator: Number.isInteger, message: 'Quantity must be a whole number' },
    },
    joinedAt: { type: Date, default: Date.now },
  },
  { _id: false },
)

const communityPurchaseSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, trim: true, default: '', maxlength: 600 },
    regularPrice: { type: Number, required: true, min: 0 },
    groupPrice: { type: Number, required: true, min: 0 },
    targetParticipants: {
      type: Number,
      required: true,
      min: 2,
      max: 500,
      validate: { validator: Number.isInteger, message: 'Target participants must be a whole number' },
    },
    participants: { type: [participantSchema], default: [] },
    status: { type: String, enum: COMMUNITY_STATUSES, default: 'OPEN', index: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true, versionKey: false },
)

communityPurchaseSchema.pre('validate', function checkPricing() {
  if (this.groupPrice >= this.regularPrice) {
    this.invalidate('groupPrice', 'Group price must be lower than regular price')
  }
})

communityPurchaseSchema.methods.toJSON = function toJSON() {
  const obj = this.toObject({ virtuals: false })
  obj.id = obj._id.toString()
  obj.participantCount = Array.isArray(obj.participants) ? obj.participants.length : 0
  return obj
}

export const CommunityPurchase = mongoose.model('CommunityPurchase', communityPurchaseSchema)
