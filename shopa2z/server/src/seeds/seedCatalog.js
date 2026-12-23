import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import mongoose from 'mongoose'
import { connectDatabase, disconnectDatabase } from '../config/database.js'
import { env } from '../config/environment.js'
import { APPROVAL_STATUS, INVENTORY_TX } from '../constants/commerce.js'
import { ACCOUNT_STATUS, ROLES } from '../constants/roles.js'
import { Category } from '../models/Category.js'
import { InventoryLog } from '../models/InventoryLog.js'
import { Product } from '../models/Product.js'
import { ProductVariant } from '../models/ProductVariant.js'
import { User } from '../models/User.js'
import { slugify } from '../utils/slug.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const FRONTEND_ROOT = path.resolve(__dirname, '../../../')
const PRODUCTS_DATA_PATH = path.join(FRONTEND_ROOT, 'src', 'data', 'products.js')
const PUBLIC_ROOT = path.join(FRONTEND_ROOT, 'public')

async function loadCatalogItems() {
  const raw = fs.readFileSync(PRODUCTS_DATA_PATH, 'utf8')
    .replace(
      "import { daysAgo } from '@/utils/format'",
      'const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString()',
    )
  const modUrl = `data:text/javascript;base64,${Buffer.from(raw, 'utf8').toString('base64')}`
  const { products } = await import(modUrl)
  if (!Array.isArray(products) || products.length === 0) {
    throw new Error('Failed to load catalog items from frontend products.js')
  }
  return products
}

function buildSku(categorySlug, oneBasedIndex) {
  const catCode = String(categorySlug || 'ITEM').replace(/[^a-z0-9]/gi, '').slice(0, 4).toUpperCase()
  return `SHPZ-${catCode}-${String(oneBasedIndex).padStart(3, '0')}`
}

function verifyLocalImage(imageUrl) {
  const rel = String(imageUrl || '').replace(/^\/+/, '')
  const fullPath = path.resolve(PUBLIC_ROOT, rel)
  if (!fullPath.startsWith(PUBLIC_ROOT) || !fs.existsSync(fullPath)) {
    throw new Error(`Referenced local image is missing: ${imageUrl}`)
  }
  return imageUrl
}

/**
 * Safe, repeatable, insert-only product catalog seeder.
 * - Uses existing frontend products.js as the single source of truth.
 * - Uses existing active SUPER_ADMIN account as owner (creates zero user accounts).
 * - Uses $setOnInsert keyed by unique slug and SKU — never overwrites existing records.
 * - Skips existing products completely (leaves variants and inventory logs untouched).
 * - Only creates InventoryLog (PURCHASE) for newly inserted variants with stock > 0.
 */
export async function runCatalogSeed() {
  const items = await loadCatalogItems()

  // Pre-flight validation before any database writes
  const seenSlugs = new Set()
  const seenSkus = new Set()
  const prepared = items.map((item, idx) => {
    const slug = slugify(item.name)
    const sku = buildSku(item.category, idx + 1)
    if (!slug) throw new Error(`Invalid slug for product #${idx + 1}: ${item.name}`)
    if (seenSlugs.has(slug)) throw new Error(`Duplicate slug detected in source catalog: ${slug}`)
    if (seenSkus.has(sku)) throw new Error(`Duplicate SKU detected in source catalog: ${sku}`)
    seenSlugs.add(slug)
    seenSkus.add(sku)

    const mrp = Number(item.mrp ?? item.price)
    const selling = Number(item.price)
    if (!Number.isFinite(mrp) || !Number.isFinite(selling) || selling < 0 || mrp < 0 || selling > mrp) {
      throw new Error(`Invalid pricing for "${item.name}": price=${selling}, mrp=${mrp}`)
    }
    const stockQuantity = Number(item.stock ?? 0)
    if (!Number.isInteger(stockQuantity) || stockQuantity < 0) {
      throw new Error(`Invalid stockQuantity for "${item.name}": ${item.stock}`)
    }

    const imageList = Array.isArray(item.images) && item.images.length ? item.images : [item.image]
    const verifiedImages = imageList.map(verifyLocalImage)

    const approvalStatus = item.status === 'Pending'
      ? APPROVAL_STATUS.PENDING
      : APPROVAL_STATUS.APPROVED

    const discountPrice = selling < mrp ? selling : null
    const specifications = {
      ...(item.specs && typeof item.specs === 'object' ? item.specs : {}),
      ...(item.warranty ? { Warranty: item.warranty } : {}),
    }

    return {
      sourceIndex: idx + 1,
      name: String(item.name).trim(),
      slug,
      sku,
      categorySlug: String(item.category).trim().toLowerCase(),
      description: String(item.description || '').trim(),
      brand: String(item.brand || 'Generic').trim(),
      images: verifiedImages,
      specifications,
      basePrice: mrp,
      discountPrice,
      kind: item.kind === 'produce' ? 'produce' : 'product',
      unit: String(item.unit || 'piece').trim(),
      popularity: Number(item.reviews || 0),
      rating: Number(item.rating || 0),
      reviewsCount: Number(item.reviews || 0),
      isActive: true,
      approvalStatus,
      stockQuantity,
    }
  })

  // Resolve existing active SUPER_ADMIN owner (never creates insecure accounts)
  const owner = await User.findOne({
    role: ROLES.SUPER_ADMIN,
    accountStatus: ACCOUNT_STATUS.ACTIVE,
  }).select('_id role accountStatus')
  if (!owner) {
    throw new Error('No active SUPER_ADMIN account found. Aborting without modifying products.')
  }

  // Resolve all required category slugs
  const uniqueCatSlugs = [...new Set(prepared.map((p) => p.categorySlug))]
  const categories = await Category.find({ slug: { $in: uniqueCatSlugs } }).select('_id slug')
  const catBySlug = new Map(categories.map((c) => [c.slug, c._id]))
  const missingCats = uniqueCatSlugs.filter((s) => !catBySlug.has(s))
  if (missingCats.length > 0) {
    throw new Error(`Missing required categories in DB: ${missingCats.join(', ')}. Run npm run seed first.`)
  }

  let productsInserted = 0
  let productsSkipped = 0
  let approvedInserted = 0
  let pendingInserted = 0
  let variantsInserted = 0
  let variantsSkipped = 0
  let inventoryLogsInserted = 0
  let zeroStockLogsSkipped = 0

  for (const item of prepared) {
    const categoryId = catBySlug.get(item.categorySlug)
    const productDoc = {
      name: item.name,
      slug: item.slug,
      description: item.description,
      brand: item.brand,
      category: categoryId,
      seller: owner._id,
      images: item.images,
      specifications: item.specifications,
      basePrice: item.basePrice,
      discountPrice: item.discountPrice,
      kind: item.kind,
      unit: item.unit,
      popularity: item.popularity,
      rating: item.rating,
      reviewsCount: item.reviewsCount,
      isActive: item.isActive,
      approvalStatus: item.approvalStatus,
    }

    const productRes = await Product.updateOne(
      { slug: item.slug },
      { $setOnInsert: productDoc },
      { upsert: true },
    )

    if (productRes.upsertedCount === 0) {
      // Strictly preserve existing product, its variants, and its inventory history
      productsSkipped += 1
      continue
    }

    productsInserted += 1
    if (item.approvalStatus === APPROVAL_STATUS.PENDING) {
      pendingInserted += 1
    } else {
      approvedInserted += 1
    }

    const insertedProductId = productRes.upsertedId

    const variantDoc = {
      product: insertedProductId,
      sku: item.sku,
      attributes: { unit: item.unit },
      price: item.basePrice,
      discountPrice: item.discountPrice,
      stockQuantity: item.stockQuantity,
      reservedQuantity: 0,
      reorderPoint: 10,
      isActive: true,
    }

    const variantRes = await ProductVariant.updateOne(
      { sku: item.sku },
      { $setOnInsert: variantDoc },
      { upsert: true },
    )

    if (variantRes.upsertedCount === 0) {
      variantsSkipped += 1
      continue
    }

    variantsInserted += 1

    if (item.stockQuantity > 0) {
      await InventoryLog.create({
        product: insertedProductId,
        variant: variantRes.upsertedId,
        seller: owner._id,
        transactionType: INVENTORY_TX.PURCHASE,
        quantityChanged: item.stockQuantity,
        previousStock: 0,
        newStock: item.stockQuantity,
        previousReserved: 0,
        newReserved: 0,
        referenceType: 'INITIAL_STOCK',
        referenceId: item.sku,
        reason: 'Initial dev catalog seed',
        performedBy: owner._id,
      })
      inventoryLogsInserted += 1
    } else {
      zeroStockLogsSkipped += 1
    }
  }

  const [totalProducts, approvedProducts, pendingProducts, totalVariants, totalInventoryLogs] = await Promise.all([
    Product.countDocuments(),
    Product.countDocuments({ approvalStatus: APPROVAL_STATUS.APPROVED, isActive: true }),
    Product.countDocuments({ approvalStatus: APPROVAL_STATUS.PENDING }),
    ProductVariant.countDocuments(),
    InventoryLog.countDocuments(),
  ])

  return {
    sourceCatalogCount: prepared.length,
    productsInserted,
    productsSkipped,
    productsUpdated: 0,
    approvedInserted,
    pendingInserted,
    variantsInserted,
    variantsSkipped,
    inventoryLogsInserted,
    zeroStockLogsSkipped,
    databaseTotals: {
      totalProducts,
      approvedProducts,
      pendingProducts,
      totalVariants,
      totalInventoryLogs,
    },
    ownerRole: owner.role,
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (isMain) {
  if (!process.argv.includes('--confirm-dev-catalog')) {
    console.error('[seed:catalog] Safety gate: pass --confirm-dev-catalog to execute.')
    process.exit(1)
  }
  if (!env.mongoUri) {
    console.error('[seed:catalog] MONGODB_URI is not set in server/.env. Aborting without changes.')
    process.exit(1)
  }
  const conn = await connectDatabase()
  if (!conn.connected) {
    console.error(`[seed:catalog] Failed to connect to MongoDB: ${conn.reason}`)
    process.exit(1)
  }
  try {
    const summary = await runCatalogSeed()
    console.log('[seed:catalog] Completed cleanly:', JSON.stringify(summary, null, 2))
  } finally {
    await disconnectDatabase()
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect()
  }
}
