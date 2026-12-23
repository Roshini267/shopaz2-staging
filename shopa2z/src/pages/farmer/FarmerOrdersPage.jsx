import { PartnerOrders } from '@/components/dashboard/PartnerOrders'
import { DashHead } from '@/components/layout/DashboardLayout'
import { usePageTitle } from '@/hooks/usePageTitle'

export default function FarmerOrdersPage() {
  usePageTitle('Farmer orders')
  return <><DashHead title="Orders" text="Accept an order, pack it, then hand it to the delivery partner." /><PartnerOrders /></>
}
