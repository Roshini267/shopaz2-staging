import { Category } from '../models/Category.js'
import { Product } from '../models/Product.js'
import { ApiError } from '../utils/ApiError.js'
import { ensureObjectId, escapeRegex, paginatedMeta, parsePagination, slugify } from '../utils/slug.js'

export async function listCategories(query = {}, includeInactive = false) {
  const { page, limit, skip } = parsePagination(query)
  const filter = {}
  if (!includeInactive) filter.isActive = true
  if (query.parent === 'root' || query.parent === 'null') {
    filter.parentCategory = null
  } else if (query.parent) {
    filter.parentCategory = ensureObjectId(query.parent, 'parentCategory')
  }
  if (query.search) {
    const re = new RegExp(escapeRegex(query.search.trim()), 'i')
    filter.$or = [{ name: re }, { description: re }, { slug: re }]
  }

  const [rawItems, total] = await Promise.all([
    Category.find(filter)
      .populate('parentCategory', 'name slug')
      .sort({ displayOrder: 1, name: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Category.countDocuments(filter),
  ])

  const items = rawItems.map((c) => ({
    ...c,
    id: c._id.toString(),
    parentCategory: c.parentCategory && typeof c.parentCategory === 'object' && c.parentCategory._id
      ? { ...c.parentCategory, id: c.parentCategory._id.toString() }
      : c.parentCategory,
  }))

  return { items, pagination: paginatedMeta(total, page, limit) }
}

export async function getCategoryById(id, includeInactive = false) {
  const oid = ensureObjectId(id, 'categoryId')
  const cat = await Category.findById(oid).populate('parentCategory', 'name slug')
  if (!cat || (!includeInactive && !cat.isActive)) {
    throw new ApiError(404, 'Category not found')
  }
  return cat
}

export async function getCategoryBySlug(slug, includeInactive = false) {
  const clean = String(slug || '').trim().toLowerCase()
  const cat = await Category.findOne({ slug: clean }).populate('parentCategory', 'name slug')
  if (!cat || (!includeInactive && !cat.isActive)) {
    throw new ApiError(404, 'Category not found')
  }
  return cat
}

export async function createCategory(body = {}) {
  const name = String(body.name ?? '').trim()
  if (name.length < 2) throw new ApiError(400, 'Category name is required (min 2 characters)')
  const slug = slugify(body.slug || name)
  if (!slug) throw new ApiError(400, 'A valid category slug is required')

  if (await Category.exists({ slug })) {
    throw new ApiError(409, `A category with slug "${slug}" already exists`)
  }

  let parentCategory = null
  if (body.parentCategory) {
    const pid = ensureObjectId(body.parentCategory, 'parentCategory')
    if (!(await Category.exists({ _id: pid }))) {
      throw new ApiError(404, 'Parent category not found')
    }
    parentCategory = pid
  }

  return Category.create({
    name,
    slug,
    description: body.description ?? '',
    image: body.image ?? '',
    parentCategory,
    isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
    displayOrder: Number.isFinite(Number(body.displayOrder)) ? Number(body.displayOrder) : 0,
  })
}

export async function updateCategory(id, body = {}) {
  const oid = ensureObjectId(id, 'categoryId')
  const cat = await Category.findById(oid)
  if (!cat) throw new ApiError(404, 'Category not found')

  if (body.name !== undefined) {
    const name = String(body.name).trim()
    if (name.length < 2) throw new ApiError(400, 'Category name must be at least 2 characters')
    cat.name = name
  }
  if (body.slug !== undefined) {
    const slug = slugify(body.slug)
    if (!slug) throw new ApiError(400, 'Invalid category slug')
    if (await Category.exists({ slug, _id: { $ne: oid } })) {
      throw new ApiError(409, `A category with slug "${slug}" already exists`)
    }
    cat.slug = slug
  }
  if (body.description !== undefined) cat.description = String(body.description)
  if (body.image !== undefined) cat.image = String(body.image)
  if (body.isActive !== undefined) cat.isActive = Boolean(body.isActive)
  if (body.displayOrder !== undefined && Number.isFinite(Number(body.displayOrder))) {
    cat.displayOrder = Number(body.displayOrder)
  }
  if (body.parentCategory !== undefined) {
    if (!body.parentCategory) {
      cat.parentCategory = null
    } else {
      const pid = ensureObjectId(body.parentCategory, 'parentCategory')
      if (pid.toString() === oid.toString()) {
        throw new ApiError(400, 'A category cannot be its own parent')
      }
      if (!(await Category.exists({ _id: pid }))) {
        throw new ApiError(404, 'Parent category not found')
      }
      cat.parentCategory = pid
    }
  }

  await cat.save()
  return cat
}

export async function deleteCategory(id, hard = false) {
  const oid = ensureObjectId(id, 'categoryId')
  const cat = await Category.findById(oid)
  if (!cat) throw new ApiError(404, 'Category not found')

  if (hard) {
    const [childCount, productCount] = await Promise.all([
      Category.countDocuments({ parentCategory: oid }),
      Product.countDocuments({ category: oid }),
    ])
    if (childCount > 0 || productCount > 0) {
      throw new ApiError(409, 'Cannot permanently delete a category with child categories or products. Deactivate it instead.')
    }
    await cat.deleteOne()
    return { deleted: true, id: oid.toString() }
  }

  cat.isActive = false
  await cat.save()
  return { deactivated: true, category: cat }
}
