import { PartnerOrders } from '@/components/dashboard/PartnerOrders'
import { DashHead } from '@/components/layout/DashboardLayout'
import { usePageTitle } from '@/hooks/usePageTitle'

export default function SellerOrdersPage() {
  usePageTitle('Seller orders')
  return <><DashHead title="Orders" text="Accept, pack and hand over. Delivery updates arrive on their own." /><PartnerOrders /></>
}
