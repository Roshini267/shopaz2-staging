import path from 'node:path'
import { fileURLToPath } from 'node:url'
import mongoose from 'mongoose'
import { connectDatabase, disconnectDatabase } from '../config/database.js'
import { env } from '../config/environment.js'
import { DEFAULT_PLATFORM_SETTINGS } from '../constants/governance.js'
import { Category } from '../models/Category.js'
import { PlatformSettings } from '../models/PlatformSettings.js'

const CORE_CATEGORIES = [
  { name: 'Fashion', slug: 'fashion', description: 'Kurtas, sarees, shirts and shoes', image: '/assets/images/catalog/cat-dress.webp', displayOrder: 1 },
  { name: 'Electronics', slug: 'electronics', description: 'Laptops, audio and wearables', image: '/assets/images/catalog/cat-laptop.webp', displayOrder: 2 },
  { name: 'Mobiles', slug: 'mobiles', description: '5G phones and accessories', image: '/assets/images/catalog/phone.webp', displayOrder: 3 },
  { name: 'Home & Living', slug: 'home', description: 'Kitchen, decor and daily needs', image: '/assets/images/catalog/cat-sofa.webp', displayOrder: 4 },
  { name: 'Fresh & Groceries', slug: 'fresh', description: 'Vegetables, fruits and staples', image: '/assets/images/catalog/cat-groceries.webp', displayOrder: 5 },
  { name: 'Beauty', slug: 'beauty', description: 'Skin, hair and personal care', image: '/assets/images/catalog/cat-beauty.webp', displayOrder: 6 },
  { name: 'Toys & Baby', slug: 'toys', description: 'Play, learn and baby care', image: '/assets/images/catalog/cat-teddy.webp', displayOrder: 7 },
  { name: 'Sports & Fitness', slug: 'sports', description: 'Cricket, gym and cycling', image: '/assets/images/catalog/cat-dumbbell.webp', displayOrder: 8 },
  { name: 'Auto Accessories', slug: 'auto', description: 'Care and tools for your vehicle', image: '/assets/images/catalog/cat-car.webp', displayOrder: 9 },
  { name: 'Furniture', slug: 'furniture', description: 'Beds, chairs and sofas', image: '/assets/images/catalog/chair.webp', displayOrder: 10 },
  { name: 'Books', slug: 'books', description: 'Study, stories and stationery', image: '/assets/images/catalog/books.webp', displayOrder: 11 },
  { name: 'Appliances', slug: 'appliances', description: 'Kitchen and home appliances', image: '/assets/images/catalog/tv.webp', displayOrder: 12 },
  { name: 'Two Wheelers', slug: 'two-wheelers', description: 'Helmets, parts and gear', image: '/assets/images/catalog/scooter.webp', displayOrder: 13 },
  { name: 'Pooja Essentials', slug: 'spiritual', description: 'Diyas, bells and malas', image: '/assets/images/catalog/diya.webp', displayOrder: 14 },
]

/**
 * Repeatable, idempotent seed function.
 * Never creates production users with insecure default passwords.
 */
export async function runSeed() {
  let categoriesCreated = 0
  for (const cat of CORE_CATEGORIES) {
    const res = await Category.updateOne(
      { slug: cat.slug },
      { $setOnInsert: { ...cat, isActive: true, parentCategory: null } },
      { upsert: true },
    )
    if (res.upsertedCount > 0) categoriesCreated += 1
  }

  const settingsRes = await PlatformSettings.updateOne(
    { key: 'default' },
    { $setOnInsert: { key: 'default', ...DEFAULT_PLATFORM_SETTINGS } },
    { upsert: true },
  )

  return {
    categoriesTotal: await Category.countDocuments(),
    categoriesCreated,
    settingsInitialized: settingsRes.upsertedCount > 0,
    devUsersSeeded: false,
    note: 'No default insecure user accounts are seeded automatically. Provision admin accounts securely via environment or CLI.',
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (isMain) {
  if (!env.mongoUri) {
    console.error('[seed] MONGODB_URI is not set in server/.env. Aborting without changes.')
    process.exit(1)
  }
  const conn = await connectDatabase()
  if (!conn.connected) {
    console.error(`[seed] Failed to connect to MongoDB: ${conn.reason}`)
    process.exit(1)
  }
  try {
    const summary = await runSeed()
    console.log('[seed] Completed cleanly:', JSON.stringify(summary, null, 2))
  } finally {
    await disconnectDatabase()
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect()
  }
}
