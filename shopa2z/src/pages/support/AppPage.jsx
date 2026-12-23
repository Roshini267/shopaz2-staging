import { BellRing } from 'lucide-react'
import { Button } from '@/components/common/Button'
import { PageHero } from '@/components/common/PageHero'
import { ErrorNote } from '@/components/common/ui'
import { TextField } from '@/components/forms/Fields'
import { useToast } from '@/context/ToastContext'
import { useForm } from '@/hooks/useForm'
import { usePageTitle } from '@/hooks/usePageTitle'
import { enquiryService } from '@/services'
import { email } from '@/utils/validate'

export default function AppPage() {
  usePageTitle('Mobile app')
  const toast = useToast()
  const f = useForm({ email: '' }, { email })
  return (
    <>
      <PageHero eyebrow="Mobile app" title="ShopA2Z in your pocket," accent="coming soon." text="The Android and iPhone apps are not published yet. The website already works well on your phone." image="/assets/images/home/app-phones.webp" imageClass="object-top" />
      <div className="wrap max-w-xl py-10"><form noValidate onSubmit={f.submit(async (v) => { await enquiryService.create({ kind: 'App launch', email: v.email }); f.reset(); toast.success('Saved. We will email you when the app is ready.') })} className="card space-y-4 p-6"><h2 className="text-xl">Tell me when it is ready</h2><TextField label="Email" type="email" autoComplete="email" {...f.field('email')} /><ErrorNote>{f.formError}</ErrorNote><Button type="submit" icon={BellRing} full busy={f.busy}>Notify me</Button></form></div>
    </>
  )
}
