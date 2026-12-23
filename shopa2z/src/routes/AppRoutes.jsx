import { lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { ScrollToTop, SiteLayout } from '@/components/layout/SiteLayout'
import { RequireRole } from './guards'

// Each page is its own file and its own download chunk.
const files = import.meta.glob('../pages/**/*.jsx')
const page = (path) => {
  const C = lazy(files[`../pages/${path}.jsx`])
  return <C />
}
const only = (roles, el) => <RequireRole roles={roles}>{el}</RequireRole>
const admins = ['admin', 'superadmin']

/** Page numbers follow the project brief. */
const open = [
  ['/', page('home/HomePage')], //                              01
  ['/categories', page('shopping/CategoriesPage')], //          02
  ['/shop', page('shopping/ProductListPage')], //               03
  ['/deals', page('shopping/DealsPage')],
  ['/product/:id', page('shopping/ProductDetailPage')], //      04
  ['/search', page('shopping/SearchPage')], //                  05
  ['/cart', page('shopping/CartPage')], //                      06
  ['/checkout', only(null, page('shopping/CheckoutPage'))], //  07
  ['/payment', only(null, page('shopping/PaymentPage'))], //    08
  ['/order-success', only(null, page('shopping/OrderSuccessPage'))],
  ['/farmers', page('farmer/FarmerHomePage')], //               14
  ['/farmer/register', page('farmer/FarmerRegisterPage')], //   15
  ['/market-prices', page('farmer/MarketPricesPage')], //       18
  ['/produce/:id', page('farmer/ProduceDetailPage')], //        19
  ['/seller/register', page('seller/SellerRegisterPage')], //   22
  ['/local-stores', page('community/LocalStoresPage')], //      28
  ['/local-services', page('community/LocalServicesPage')], //  29
  ['/travel', page('travel/TravelHomePage')], //                30
  ['/travel/transport', page('travel/TransportPage')], //       31
  ['/travel/hotels', page('travel/HotelsPage')], //             32
  ['/temples', page('temple/TemplesPage')], //                  33
  ['/darshan', page('temple/DarshanPage')], //                  34
  ['/darshan/:id', page('temple/DarshanPage')],
  ['/community', page('community/CommunityPage')], //           35
  ['/help', page('support/HelpPage')], //                       45
  ['/about', page('support/AboutPage')], //                     46
  ['/privacy', page('support/PrivacyPage')],
  ['/terms', page('support/TermsPage')],
  ['/app', page('support/AppPage')],
  ['*', page('support/NotFoundPage')],
]
const customer = [
  ['/wishlist', page('customer/WishlistPage')], //                        09
  ['/account', only(null, page('customer/AccountPage'))], //              10
  ['/orders', only(null, page('customer/OrdersPage'))], //                11
  ['/orders/:id/track', only(null, page('customer/OrderTrackingPage'))], // 12
  ['/returns', only(null, page('customer/ReturnsPage'))], //              13
  ['/rewards', only(null, page('customer/RewardsPage'))], //              36
]
const farmer = [
  ['/farmer/dashboard', page('farmer/FarmerDashboardPage')], // 16
  ['/farmer/add-produce', page('farmer/AddProducePage')], //    17
  ['/farmer/listings', page('farmer/FarmerListingsPage')],
  ['/farmer/orders', page('farmer/FarmerOrdersPage')], //       20
  ['/farmer/earnings', page('farmer/FarmerEarningsPage')], //   21
]
const seller = [
  ['/seller/dashboard', page('seller/SellerDashboardPage')], // 23
  ['/seller/add-product', page('seller/AddProductPage')], //    24
  ['/seller/inventory', page('seller/InventoryPage')], //       25
  ['/seller/orders', page('seller/SellerOrdersPage')], //       26
  ['/seller/returns', page('seller/SellerReturnsPage')],
  ['/seller/analytics', page('seller/AnalyticsPage')], //       27
]
const admin = [
  ['/admin', page('admin/AdminDashboardPage')], //              37
  ['/admin/users', page('admin/UsersPage')], //                 38
  ['/admin/verification', page('admin/VerificationPage')], //   39
  ['/admin/products', page('admin/ProductsPage')], //           40
  ['/admin/orders', page('admin/OrdersPage')], //               41
  ['/admin/complaints', page('admin/ComplaintsPage')], //       42
  ['/admin/payments', page('admin/PaymentsPage')], //           43
  ['/admin/banners', page('admin/BannersPage')],
  ['/admin/commissions', page('admin/CommissionsPage')],
  ['/admin/payouts', page('admin/PayoutsPage')],
  ['/admin/settings', page('admin/SettingsPage')],
  ['/admin/audit-logs', page('admin/AuditLogsPage')],
  ['/admin/reports', page('admin/ReportsPage')], //             44
]
const auth = [
  ['/login', page('authentication/LoginPage')], ['/register', page('authentication/RegisterPage')], ['/forgot-password', page('authentication/ForgotPasswordPage')], ['/verify-otp', page('authentication/OtpPage')], ['/reset-password', page('authentication/ResetPasswordPage')], ['/registration-success', page('authentication/RegistrationSuccessPage')], ['/logout', page('authentication/LogoutPage')],
]
const list = (rows) => rows.map(([path, element]) => <Route key={path} path={path} element={element} />)
const area = (name, roles, rows) => <Route element={roles ? only(roles, <DashboardLayout area={name} />) : <DashboardLayout area={name} />}>{list(rows)}</Route>

export const AppRoutes = () => (
  <>
    <ScrollToTop />
    <Routes>
      <Route element={<AuthLayout />}>{list(auth)}</Route>
      <Route element={<SiteLayout />}>
        {list(open)}
        {area('customer', null, customer)}
        {area('farmer', ['farmer'], farmer)}
        {area('seller', ['seller'], seller)}
        {area('delivery', ['delivery'], [['/delivery/dashboard', page('delivery/DeliveryDashboardPage')]])}
        {area('admin', admins, admin)}
        <Route path="/farmer" element={<Navigate to="/farmer/dashboard" replace />} />
        <Route path="/seller" element={<Navigate to="/seller/dashboard" replace />} />
      </Route>
    </Routes>
  </>
)
