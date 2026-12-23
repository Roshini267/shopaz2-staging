import mongoose from 'mongoose'
import { ACCOUNT_STATUS, ALL_ACCOUNT_STATUSES, ALL_ROLES, ROLES } from '../constants/roles.js'

const addressSchema = new mongoose.Schema(
  {
    id: { type: String, trim: true },
    label: { type: String, trim: true, maxlength: 40 },
    name: { type: String, trim: true, maxlength: 100 },
    phone: { type: String, trim: true, maxlength: 20 },
    line: { type: String, trim: true, maxlength: 250 },
    city: { type: String, trim: true, maxlength: 100 },
    state: { type: String, trim: true, maxlength: 100 },
    pincode: { type: String, trim: true, maxlength: 12 },
    isDefault: { type: Boolean, default: false },
  },
  { _id: false },
)

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters'],
      maxlength: [100, 'Full name must be at most 100 characters'],
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: undefined,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
    },
    phone: {
      type: String,
      trim: true,
      default: undefined,
      match: [/^[6-9]\d{9}$/, 'Please provide a valid 10-digit mobile number'],
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ALL_ROLES,
      default: ROLES.CUSTOMER,
      index: true,
    },
    accountStatus: {
      type: String,
      enum: ALL_ACCOUNT_STATUSES,
      default: ACCOUNT_STATUS.ACTIVE,
      index: true,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    isPhoneVerified: {
      type: Boolean,
      default: false,
    },
    // Preserved optional profile metadata for existing ShopA2Z roles
    business: { type: String, trim: true, maxlength: 120 },
    village: { type: String, trim: true, maxlength: 100 },
    district: { type: String, trim: true, maxlength: 100 },
    city: { type: String, trim: true, maxlength: 100 },
    state: { type: String, trim: true, maxlength: 100 },
    dob: { type: String, trim: true, maxlength: 20 },
    gender: { type: String, trim: true, maxlength: 30 },
    addresses: { type: [addressSchema], default: [] },
    prefs: { type: mongoose.Schema.Types.Mixed, default: {} },
    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
)

// Partial unique indexes: enforce uniqueness whenever email or phone is supplied, without colliding on missing values.
userSchema.index(
  { email: 1 },
  { unique: true, partialFilterExpression: { email: { $type: 'string' } } },
)
userSchema.index(
  { phone: 1 },
  { unique: true, partialFilterExpression: { phone: { $type: 'string' } } },
)

userSchema.pre('validate', function ensureContact() {
  if (!this.email && !this.phone) {
    this.invalidate('email', 'Either an email address or a mobile number is required')
  }
})

/** Safe public serialization — never exposes passwordHash or internal fields. */
userSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    id: this._id.toString(),
    fullName: this.fullName,
    email: this.email ?? null,
    phone: this.phone ?? null,
    role: this.role,
    accountStatus: this.accountStatus,
    isEmailVerified: Boolean(this.isEmailVerified),
    isPhoneVerified: Boolean(this.isPhoneVerified),
    business: this.business ?? undefined,
    village: this.village ?? undefined,
    district: this.district ?? undefined,
    city: this.city ?? undefined,
    state: this.state ?? undefined,
    dob: this.dob ?? undefined,
    gender: this.gender ?? undefined,
    addresses: this.addresses ?? [],
    prefs: this.prefs ?? {},
    lastLoginAt: this.lastLoginAt ?? null,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  }
}

export const User = mongoose.model('User', userSchema)
