import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import multer from 'multer'
import { ALLOWED_IMAGE_MIME_TYPES, MAX_UPLOAD_SIZE_BYTES } from '../constants/operations.js'
import { ADMIN_ROLES } from '../constants/roles.js'
import { Product } from '../models/Product.js'
import { UploadedFile } from '../models/UploadedFile.js'
import { ApiError } from '../utils/ApiError.js'
import { env } from '../config/environment.js'
import { ensureObjectId } from '../utils/slug.js'

/**
 * Returns non-secret status metadata about the active media storage driver.
 * Set STORAGE_DRIVER=cloudinary or s3 only after configuring credentials and installing the SDK.
 */
export function getStorageStatus() {
  const driver = env.storage.driver || 'local'
  const cloudinaryReady = Boolean(env.storage.cloudinaryCloudName && env.storage.cloudinaryApiKey && env.storage.cloudinaryApiSecret)
  const s3Ready = Boolean(env.storage.s3Bucket && env.storage.s3Region)
  return {
    driver,
    persistent: driver !== 'local',
    cloudConfigured: driver === 'cloudinary' ? cloudinaryReady : driver === 's3' ? s3Ready : false,
  }
}

const __dirname = path.dirname(fileURLToPath(import.meta.url))
export const UPLOADS_ROOT = path.resolve(__dirname, '../../uploads')

if (!fs.existsSync(UPLOADS_ROOT)) {
  fs.mkdirSync(UPLOADS_ROOT, { recursive: true })
}

const MIME_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
}

function safeResolveUpload(filename) {
  const clean = path.basename(String(filename || ''))
  const full = path.resolve(UPLOADS_ROOT, clean)
  if (!full.startsWith(UPLOADS_ROOT + path.sep)) {
    throw new ApiError(400, 'Invalid filename')
  }
  return full
}

function hasValidImageMagicBytes(buffer, mimeType) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return false
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff
  }
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    )
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    )
  }
  return false
}

const localStorageDriver = {
  name: 'local',
  save(file) {
    const ext = MIME_EXT[file.mimetype]
    if (!ext) throw new ApiError(400, 'Unsupported image type')
    if (!hasValidImageMagicBytes(file.buffer, file.mimetype)) {
      throw new ApiError(400, 'File contents do not match the declared image format')
    }
    const filename = `${Date.now()}-${crypto.randomBytes(12).toString('hex')}${ext}`
    const dest = safeResolveUpload(filename)
    fs.writeFileSync(dest, file.buffer)
    return { filename, url: `/uploads/${filename}`, storageDriver: 'local' }
  },
  remove(filename) {
    const target = safeResolveUpload(filename)
    if (fs.existsSync(target)) {
      fs.unlinkSync(target)
    }
  },
}

// Swap this adapter for S3 / R2 / GCS when moving to cloud object storage in production.
const storage = localStorageDriver

export const imageUploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_SIZE_BYTES, files: 6 },
  fileFilter(_req, file, cb) {
    if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.mimetype)) {
      return cb(new ApiError(400, 'Only JPEG, PNG, and WebP images are allowed'))
    }
    return cb(null, true)
  },
})

export async function saveUploadedImages({ files, user, purpose = 'PRODUCT_IMAGE', productId = null }) {
  if (!Array.isArray(files) || files.length === 0) {
    throw new ApiError(400, 'Please attach at least one image file')
  }

  let product = null
  if (productId) {
    const pid = ensureObjectId(productId, 'productId')
    product = await Product.findById(pid)
    if (!product) throw new ApiError(404, 'Product not found')
    const isAdmin = ADMIN_ROLES.includes(user.role)
    if (!isAdmin && product.seller.toString() !== user._id.toString()) {
      throw new ApiError(403, 'You can only upload images to your own products')
    }
  }

  const saved = []
  for (const file of files) {
    const stored = storage.save(file)
    const record = await UploadedFile.create({
      owner: user._id,
      purpose: purpose === 'RETURN_EVIDENCE' ? 'RETURN_EVIDENCE' : 'PRODUCT_IMAGE',
      filename: stored.filename,
      originalName: String(file.originalname || stored.filename).slice(0, 255),
      mimeType: file.mimetype,
      size: file.size,
      storageDriver: stored.storageDriver,
      url: stored.url,
      product: product ? product._id : null,
    })
    saved.push(record.toJSON())
  }

  if (product) {
    product.images.push(...saved.map((f) => f.url))
    await product.save()
  }

  return saved
}

export async function deleteUploadedImage({ fileId, user }) {
  const fid = ensureObjectId(fileId, 'fileId')
  const record = await UploadedFile.findById(fid)
  if (!record) throw new ApiError(404, 'Uploaded file not found')

  const isAdmin = ADMIN_ROLES.includes(user.role)
  if (!isAdmin && record.owner.toString() !== user._id.toString()) {
    throw new ApiError(403, 'You do not have permission to delete this image')
  }

  storage.remove(record.filename)

  if (record.product) {
    await Product.findByIdAndUpdate(record.product, { $pull: { images: record.url } })
  }
  await record.deleteOne()

  return { deleted: true, id: fid.toString() }
}

export async function replaceUploadedImage({ fileId, file, user }) {
  if (!file) throw new ApiError(400, 'Please attach a replacement image file')
  const fid = ensureObjectId(fileId, 'fileId')
  const record = await UploadedFile.findById(fid)
  if (!record) throw new ApiError(404, 'Uploaded file not found')

  const isAdmin = ADMIN_ROLES.includes(user.role)
  if (!isAdmin && record.owner.toString() !== user._id.toString()) {
    throw new ApiError(403, 'You do not have permission to replace this image')
  }

  const oldUrl = record.url
  const oldFilename = record.filename
  const stored = storage.save(file)

  record.filename = stored.filename
  record.originalName = String(file.originalname || stored.filename).slice(0, 255)
  record.mimeType = file.mimetype
  record.size = file.size
  record.url = stored.url
  await record.save()

  if (record.product) {
    const product = await Product.findById(record.product)
    if (product) {
      product.images = product.images.map((u) => (u === oldUrl ? stored.url : u))
      await product.save()
    }
  }

  storage.remove(oldFilename)
  return record.toJSON()
}

export async function listMyUploads(user, query = {}) {
  const filter = ADMIN_ROLES.includes(user.role) && query.all === 'true' ? {} : { owner: user._id }
  if (query.product) filter.product = ensureObjectId(query.product, 'product')
  const rows = await UploadedFile.find(filter).sort({ createdAt: -1 }).limit(100)
  return rows.map((r) => r.toJSON())
}
