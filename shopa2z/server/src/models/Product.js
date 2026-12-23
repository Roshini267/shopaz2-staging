import mongoose from 'mongoose'
import { ALL_APPROVAL_STATUSES, APPROVAL_STATUS } from '../constants/commerce.js'

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      minlength: [2, 'Product name must be at least 2 characters'],
      maxlength: [160, 'Product name must be at most 160 characters'],
    },
    slug: {
      type: String,
      required: [true, 'Product slug is required'],
      trim: true,
      lowercase: true,
      unique: true,
      index: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [4000, 'Description must be at most 4000 characters'],
    },
    brand: {
      type: String,
      trim: true,
      default: 'Generic',
      maxlength: [100, 'Brand must be at most 100 characters'],
      index: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
      index: true,
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Seller is required'],
      index: true,
    },
    images: {
      type: [String],
      default: [],
    },
    specifications: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    basePrice: {
      type: Number,
      required: [true, 'Base price is required'],
      min: [0, 'Base price cannot be negative'],
    },
    discountPrice: {
      type: Number,
      default: null,
      min: [0, 'Discount price cannot be negative'],
    },
    kind: {
      type: String,
      enum: ['product', 'produce'],
      default: 'product',
    },
    unit: {
      type: String,
      trim: true,
      default: 'piece',
      maxlength: [30, 'Unit must be at most 30 characters'],
    },
    popularity: {
      type: Number,
      default: 0,
      min: 0,
      index: true,
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviewsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    approvalStatus: {
      type: String,
      enum: ALL_APPROVAL_STATUSES,
      default: APPROVAL_STATUS.PENDING,
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
)

productSchema.index({ category: 1, approvalStatus: 1, isActive: 1 })
productSchema.index({ seller: 1, isActive: 1 })
productSchema.index({ name: 'text', brand: 'text', description: 'text' })

productSchema.pre('validate', function validatePricing() {
  if (this.discountPrice !== null && this.discountPrice !== undefined && this.discountPrice > this.basePrice) {
    this.invalidate('discountPrice', 'Discount price cannot exceed base price')
  }
})

productSchema.methods.toJSON = function toJSON() {
  const obj = this.toObject({ virtuals: false })
  obj.id = obj._id.toString()
  return obj
}

export const Product = mongoose.model('Product', productSchema)
