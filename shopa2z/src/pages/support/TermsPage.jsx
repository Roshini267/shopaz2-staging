import { LegalPage } from '@/components/common/Prose'
import { usePageTitle } from '@/hooks/usePageTitle'

export default function TermsPage() {
  usePageTitle('Terms and conditions')
  return <LegalPage title="Terms and Conditions" sections={[['A demo, not a shop', 'This build shows how ShopA2Z will work. Orders, payments, refunds, bookings and settlements are simulated and create no obligation.'], ['Selling on ShopA2Z', 'Farmers and sellers will be responsible for accurate listings, fair weights and safe products. New sellers are verified before they can list.'], ['Travel and temples', 'ShopA2Z shares information and takes enquiries. Tickets and darshan passes are issued only by the operator or temple authority.'], ['Prices', 'Market prices, fares and room rates in this build are samples.']]} />
}
