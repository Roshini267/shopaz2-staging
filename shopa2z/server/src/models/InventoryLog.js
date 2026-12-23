import mongoose from 'mongoose'
import { ALL_INVENTORY_TX } from '../constants/commerce.js'

const inventoryLogSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true,
    },
    variant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProductVariant',
      required: true,
      index: true,
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    transactionType: {
      type: String,
      enum: ALL_INVENTORY_TX,
      required: true,
      index: true,
    },
    quantityChanged: {
      type: Number,
      required: true,
    },
    previousStock: {
      type: Number,
      required: true,
      min: 0,
    },
    newStock: {
      type: Number,
      required: true,
      min: 0,
    },
    previousReserved: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    newReserved: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    referenceType: {
      type: String,
      trim: true,
      default: 'MANUAL',
      maxlength: 40,
    },
    referenceId: {
      type: String,
      trim: true,
      default: '',
      maxlength: 100,
    },
    reason: {
      type: String,
      trim: true,
      default: '',
      maxlength: 300,
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  },
)

inventoryLogSchema.index({ variant: 1, createdAt: -1 })
inventoryLogSchema.index({ seller: 1, createdAt: -1 })

export const InventoryLog = mongoose.model('InventoryLog', inventoryLogSchema)
