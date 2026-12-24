import mongoose from 'mongoose'

export const COMPLAINT_STATUSES = Object.freeze(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'])
export const COMPLAINT_CATEGORIES = Object.freeze(['ORDER', 'DELIVERY', 'PRODUCT', 'PAYMENT', 'ACCOUNT', 'OTHER'])

const complaintSchema = new mongoose.Schema(
  {
    ticketNumber: { type: String, required: true, unique: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
    category: { type: String, enum: COMPLAINT_CATEGORIES, default: 'OTHER' },
    subject: { type: String, required: true, trim: true, maxlength: 160 },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    status: { type: String, enum: COMPLAINT_STATUSES, default: 'OPEN', index: true },
    adminRemarks: { type: String, trim: true, default: '', maxlength: 1000 },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
)

complaintSchema.index({ status: 1, createdAt: -1 })

complaintSchema.methods.toJSON = function toJSON() {
  const obj = this.toObject({ virtuals: false })
  obj.id = obj._id.toString()
  return obj
}

export const Complaint = mongoose.model('Complaint', complaintSchema)
