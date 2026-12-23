import { MapPinOff } from 'lucide-react'
import { Button } from '@/components/common/Button'
import { EmptyState } from '@/components/common/ui'
import { usePageTitle } from '@/hooks/usePageTitle'

export default function NotFoundPage() {
  usePageTitle('Page not found')
  return <div className="wrap py-16"><EmptyState heading="h1" icon={MapPinOff} title="We could not find that page" text="The link may be old, or the address may have a typo." action={<div className="flex flex-wrap justify-center gap-3"><Button to="/">Go to homepage</Button><Button to="/help" variant="outline">Help Centre</Button></div>} /></div>
}
