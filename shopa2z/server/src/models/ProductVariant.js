import mongoose from 'mongoose'

const productVariantSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Product reference is required'],
      index: true,
    },
    sku: {
      type: String,
      required: [true, 'SKU is required'],
      trim: true,
      uppercase: true,
      unique: true,
      index: true,
      maxlength: [64, 'SKU must be at most 64 characters'],
    },
    attributes: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    price: {
      type: Number,
      required: [true, 'Variant price is required'],
      min: [0, 'Variant price cannot be negative'],
    },
    discountPrice: {
      type: Number,
      default: null,
      min: [0, 'Discount price cannot be negative'],
    },
    stockQuantity: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'Stock quantity cannot be negative'],
      validate: {
        validator: Number.isInteger,
        message: 'Stock quantity must be a whole number',
      },
    },
    reservedQuantity: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'Reserved quantity cannot be negative'],
      validate: {
        validator: Number.isInteger,
        message: 'Reserved quantity must be a whole number',
      },
    },
    reorderPoint: {
      type: Number,
      required: true,
      default: 10,
      min: [0, 'Reorder point cannot be negative'],
      validate: {
        validator: Number.isInteger,
        message: 'Reorder point must be a whole number',
      },
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
)

productVariantSchema.virtual('availableStock').get(function availableStock() {
  return Math.max(0, (this.stockQuantity || 0) - (this.reservedQuantity || 0))
})

productVariantSchema.virtual('effectivePrice').get(function effectivePrice() {
  return this.discountPrice !== null && this.discountPrice !== undefined
    ? this.discountPrice
    : this.price
})

productVariantSchema.virtual('stockState').get(function stockState() {
  const available = Math.max(0, (this.stockQuantity || 0) - (this.reservedQuantity || 0))
  if (available <= 0) return 'OUT_OF_STOCK'
  if (available <= (this.reorderPoint ?? 0)) return 'LOW_STOCK'
  return 'IN_STOCK'
})

productVariantSchema.pre('validate', function validateVariant() {
  if (this.discountPrice !== null && this.discountPrice !== undefined && this.discountPrice > this.price) {
    this.invalidate('discountPrice', 'Discount price cannot exceed variant price')
  }
  if (this.reservedQuantity > this.stockQuantity) {
    this.invalidate('reservedQuantity', 'Reserved quantity cannot exceed stock quantity')
  }
})

export const ProductVariant = mongoose.model('ProductVariant', productVariantSchema)
