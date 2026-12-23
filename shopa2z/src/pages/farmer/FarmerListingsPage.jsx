import { PackagePlus } from 'lucide-react'
import { Button } from '@/components/common/Button'
import { StockManager } from '@/components/dashboard/StockManager'
import { DashHead } from '@/components/layout/DashboardLayout'
import { usePageTitle } from '@/hooks/usePageTitle'

export default function FarmerListingsPage() {
  usePageTitle('My produce')
  return <><DashHead title="My produce" text="Update stock and prices, or pause a listing."><Button to="/farmer/add-produce" variant="gold" icon={PackagePlus}>Add produce</Button></DashHead><StockManager addTo="/farmer/add-produce" addLabel="Add produce" /></>
}
