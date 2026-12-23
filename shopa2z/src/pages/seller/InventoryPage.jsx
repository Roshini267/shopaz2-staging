import { PackagePlus } from 'lucide-react'
import { Button } from '@/components/common/Button'
import { StockManager } from '@/components/dashboard/StockManager'
import { DashHead } from '@/components/layout/DashboardLayout'
import { usePageTitle } from '@/hooks/usePageTitle'

export default function InventoryPage() {
  usePageTitle('Inventory')
  return <><DashHead title="Inventory" text="Stock changes show to customers right away."><Button to="/seller/add-product" variant="gold" icon={PackagePlus}>Add product</Button></DashHead><StockManager addTo="/seller/add-product" addLabel="Add product" /></>
}
