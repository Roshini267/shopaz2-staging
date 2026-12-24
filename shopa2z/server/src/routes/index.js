import { Router } from 'express'
import adminRoutes from './admin.routes.js'
import authRoutes from './auth.routes.js'
import bannerRoutes from './banner.routes.js'
import cartRoutes from './cart.routes.js'
import categoryRoutes from './category.routes.js'
import communityRoutes from './community.routes.js'
import complaintRoutes from './complaint.routes.js'
import couponRoutes from './coupon.routes.js'
import deliveryRoutes from './delivery.routes.js'
import deliveryPartnerRoutes from './deliveryPartner.routes.js'
import healthRoutes from './health.routes.js'
import inventoryRoutes from './inventory.routes.js'
import notificationRoutes from './notification.routes.js'
import orderRoutes from './order.routes.js'
import productRoutes from './product.routes.js'
import protectedRoutes from './protected.routes.js'
import refundRoutes from './refund.routes.js'
import returnRoutes from './return.routes.js'
import rewardRoutes from './reward.routes.js'
import uploadRoutes from './upload.routes.js'
import wishlistRoutes from './wishlist.routes.js'

const router = Router()

router.use('/health', healthRoutes)
router.use('/auth', authRoutes)
router.use('/banners', bannerRoutes)
router.use('/categories', categoryRoutes)
router.use('/products', productRoutes)
router.use('/inventory', inventoryRoutes)
router.use('/cart', cartRoutes)
router.use('/wishlist', wishlistRoutes)
router.use('/orders', orderRoutes)
router.use('/coupons', couponRoutes)
router.use('/complaints', complaintRoutes)
router.use('/community', communityRoutes)
router.use('/rewards', rewardRoutes)
router.use('/delivery-partners', deliveryPartnerRoutes)
router.use('/deliveries', deliveryRoutes)
router.use('/returns', returnRoutes)
router.use('/refunds', refundRoutes)
router.use('/uploads', uploadRoutes)
router.use('/notifications', notificationRoutes)
router.use('/admin', adminRoutes)
router.use('/', protectedRoutes)

export default router
