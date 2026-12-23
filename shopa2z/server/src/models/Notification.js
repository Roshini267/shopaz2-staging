import mongoose from 'mongoose'

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: { type: String, required: true, trim: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    message: { type: String, required: true, trim: true, maxlength: 500 },
    link: { type: String, trim: true, default: '' },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    isRead: { type: Boolean, default: false, index: true },
    readAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
)

notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 })

notificationSchema.methods.toJSON = function toJSON() {
  const obj = this.toObject({ virtuals: false })
  obj.id = obj._id.toString()
  return obj
}

export const Notification = mongoose.model('Notification', notificationSchema)
