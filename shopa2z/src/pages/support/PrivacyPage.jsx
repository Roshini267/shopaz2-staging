import { LegalPage } from '@/components/common/Prose'
import { usePageTitle } from '@/hooks/usePageTitle'

export default function PrivacyPage() {
  usePageTitle('Privacy policy')
  return <LegalPage title="Privacy Policy" sections={[['What this demo stores', 'Your demo account, cart, orders, listings and photos are saved in this browser only. Nothing is sent to a server.'], ['How to clear it', 'Choose Reset demo data at the bottom of any page, or clear the site data in your browser.'], ['When ShopA2Z goes live', 'The final policy will explain what is collected, why, how long it is kept, who it is shared with, and how to ask for a copy or deletion.'], ['Payments', 'Card and bank details will be handled by a licensed payment gateway and will not be stored by ShopA2Z.']]} />
}
