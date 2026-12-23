import mongoose from 'mongoose'
import { DEFAULT_PLATFORM_SETTINGS } from '../constants/governance.js'

const platformSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: 'default', immutable: true },
    general: { type: mongoose.Schema.Types.Mixed, default: () => ({ ...DEFAULT_PLATFORM_SETTINGS.general }) },
    commerce: { type: mongoose.Schema.Types.Mixed, default: () => ({ ...DEFAULT_PLATFORM_SETTINGS.commerce }) },
    tax: { type: mongoose.Schema.Types.Mixed, default: () => ({ ...DEFAULT_PLATFORM_SETTINGS.tax }) },
    returns: { type: mongoose.Schema.Types.Mixed, default: () => ({ ...DEFAULT_PLATFORM_SETTINGS.returns }) },
    inventory: { type: mongoose.Schema.Types.Mixed, default: () => ({ ...DEFAULT_PLATFORM_SETTINGS.inventory }) },
    seller: { type: mongoose.Schema.Types.Mixed, default: () => ({ ...DEFAULT_PLATFORM_SETTINGS.seller }) },
    notifications: { type: mongoose.Schema.Types.Mixed, default: () => ({ ...DEFAULT_PLATFORM_SETTINGS.notifications }) },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true, versionKey: false },
)

platformSettingsSchema.methods.toJSON = function toJSON() {
  const obj = this.toObject({ virtuals: false })
  obj.id = obj._id.toString()
  return obj
}

export const PlatformSettings = mongoose.model('PlatformSettings', platformSettingsSchema)
