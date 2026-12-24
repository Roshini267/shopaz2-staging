import mongoose from 'mongoose'

export const REWARD_TX_TYPES = Object.freeze(['EARN', 'REDEEM', 'ADJUST', 'EXPIRE'])

const rewardTransactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: REWARD_TX_TYPES, required: true },
    points: {
      type: Number,
      required: true,
      min: 1,
      validate: { validator: Number.isInteger, message: 'Points must be a positive whole number' },
    },
    description: { type: String, required: true, trim: true, maxlength: 240 },
    referenceId: { type: String, trim: true, default: '', maxlength: 100 },
    balanceAfter: { type: Number, required: true, min: 0 },
  },
  { timestamps: true, versionKey: false },
)

rewardTransactionSchema.index({ user: 1, createdAt: -1 })

rewardTransactionSchema.methods.toJSON = function toJSON() {
  const obj = this.toObject({ virtuals: false })
  obj.id = obj._id.toString()
  return obj
}

export const RewardTransaction = mongoose.model('RewardTransaction', rewardTransactionSchema)
