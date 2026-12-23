import mongoose from 'mongoose'

const uploadedFileSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    purpose: {
      type: String,
      enum: ['PRODUCT_IMAGE', 'RETURN_EVIDENCE'],
      default: 'PRODUCT_IMAGE',
    },
    filename: { type: String, required: true, unique: true, index: true },
    originalName: { type: String, required: true, maxlength: 255 },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true, min: 1 },
    storageDriver: { type: String, default: 'local' },
    url: { type: String, required: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null, index: true },
  },
  { timestamps: true, versionKey: false },
)

uploadedFileSchema.methods.toJSON = function toJSON() {
  const obj = this.toObject({ virtuals: false })
  obj.id = obj._id.toString()
  return obj
}

export const UploadedFile = mongoose.model('UploadedFile', uploadedFileSchema)
