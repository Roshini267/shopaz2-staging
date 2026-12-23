import { Bell, Boxes, ChartLine, ClipboardList, FileClock, Gift, Heart, Image, IndianRupee, LayoutDashboard, MapPin, MessageSquareWarning, Package, PackagePlus, Percent, RotateCcw, Settings, ShieldCheck, ShoppingBag, Sprout, Truck, User, Users, Wallet } from 'lucide-react'

/** Sidebar and account-menu links for each role. */
export const roleLinks = {
  customer: [
    ['My Account', '/account', User], ['My Orders', '/orders', Package], ['Wishlist', '/wishlist', Heart], ['Returns & Refunds', '/returns', RotateCcw], ['Rewards', '/rewards', Gift], ['Notifications', '/account?tab=notifications', Bell],
  ],
  farmer: [
    ['Dashboard', '/farmer/dashboard', LayoutDashboard], ['Add produce', '/farmer/add-produce', PackagePlus], ['My produce', '/farmer/listings', Sprout], ['Orders', '/farmer/orders', ClipboardList], ['Earnings', '/farmer/earnings', IndianRupee], ['Market prices', '/market-prices', ChartLine],
  ],
  seller: [
    ['Dashboard', '/seller/dashboard', LayoutDashboard], ['Add product', '/seller/add-product', PackagePlus], ['Inventory', '/seller/inventory', Boxes], ['Orders', '/seller/orders', ClipboardList], ['Returns', '/seller/returns', RotateCcw], ['Sales analytics', '/seller/analytics', ChartLine],
  ],
  delivery: [['My deliveries', '/delivery/dashboard', Truck]],
  admin: [
    ['Dashboard', '/admin', LayoutDashboard], ['Users', '/admin/users', Users], ['Verification', '/admin/verification', ShieldCheck], ['Products', '/admin/products', ShoppingBag], ['Orders & delivery', '/admin/orders', Truck], ['Complaints', '/admin/complaints', MessageSquareWarning], ['Payments', '/admin/payments', Wallet], ['Banners', '/admin/banners', Image], ['Commissions', '/admin/commissions', Percent], ['Payouts', '/admin/payouts', IndianRupee], ['Reports', '/admin/reports', ChartLine], ['Settings', '/admin/settings', Settings], ['Audit logs', '/admin/audit-logs', FileClock],
  ],
}
roleLinks.superadmin = roleLinks.admin
export const profileLink = ['My profile', '/account', MapPin]
