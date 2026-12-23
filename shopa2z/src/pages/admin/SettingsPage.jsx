import { useCallback, useEffect, useState } from 'react'
import { Button } from '@/components/common/Button'
import { LiveModeNotice } from '@/components/common/LiveModeNotice'
import { ErrorNote, Skeleton } from '@/components/common/ui'
import { Checkbox, TextField } from '@/components/forms/Fields'
import { DashHead } from '@/components/layout/DashboardLayout'
import { useToast } from '@/context/ToastContext'
import { usePageTitle } from '@/hooks/usePageTitle'
import { adminApi } from '@/services'
import { USE_MOCK } from '@/services/apiClient'

export default function SettingsPage() {
  usePageTitle('Platform settings')
  const toast = useToast()
  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(!USE_MOCK)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (USE_MOCK) return
    setLoading(true); setError('')
    try {
      const res = await adminApi.getSettings()
      setSettings(res.settings)
    } catch (e) { setError(e.message) } finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const patch = (section, key, val) => setSettings((s) => ({ ...s, [section]: { ...s[section], [key]: val } }))

  const save = async (e) => {
    e.preventDefault(); setBusy(true); setError('')
    try {
      const res = await adminApi.updateSettings(settings)
      setSettings(res.settings)
      toast.success('Platform settings saved')
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  return (
    <>
      <DashHead title="Platform Settings" text="Configure commerce, tax, returns, inventory, seller commission, and notifications." />
      {USE_MOCK ? <LiveModeNotice feature="Platform settings" /> : loading ? <Skeleton rows={4} /> : settings && (
        <form onSubmit={save} className="space-y-5">
          <ErrorNote>{error}</ErrorNote>
          <section className="card grid gap-4 p-5 sm:grid-cols-2">
            <h2 className="text-xl sm:col-span-2">General</h2>
            <TextField id="s-name" label="Website name" value={settings.general.websiteName} onChange={(e) => patch('general', 'websiteName', e.target.value)} />
            <TextField id="s-email" label="Support email" value={settings.general.supportEmail} onChange={(e) => patch('general', 'supportEmail', e.target.value)} />
            <TextField id="s-desc" label="Description" className="sm:col-span-2" value={settings.general.websiteDescription} onChange={(e) => patch('general', 'websiteDescription', e.target.value)} />
          </section>
          <section className="card grid gap-4 p-5 sm:grid-cols-3">
            <h2 className="text-xl sm:col-span-3">Commerce & Inventory</h2>
            <TextField id="s-del" label="Default delivery charge" type="number" value={settings.commerce.defaultDeliveryCharge} onChange={(e) => patch('commerce', 'defaultDeliveryCharge', Number(e.target.value))} />
            <TextField id="s-free" label="Free delivery threshold" type="number" value={settings.commerce.freeDeliveryThreshold} onChange={(e) => patch('commerce', 'freeDeliveryThreshold', Number(e.target.value))} />
            <TextField id="s-reorder" label="Default reorder threshold" type="number" value={settings.inventory.defaultReorderThreshold} onChange={(e) => patch('inventory', 'defaultReorderThreshold', Number(e.target.value))} />
          </section>
          <section className="card grid gap-4 p-5 sm:grid-cols-3">
            <h2 className="text-xl sm:col-span-3">Seller, Returns & Tax</h2>
            <TextField id="s-comm" label="Default commission (%)" type="number" min="0" max="100" value={settings.seller.defaultCommissionPercent} onChange={(e) => patch('seller', 'defaultCommissionPercent', Number(e.target.value))} />
            <TextField id="s-ret" label="Return window (days)" type="number" min="0" max="90" value={settings.returns.returnWindowDays} onChange={(e) => patch('returns', 'returnWindowDays', Number(e.target.value))} />
            <TextField id="s-gst" label="Default GST (%)" type="number" min="0" max="100" value={settings.tax.defaultGstPercent} onChange={(e) => patch('tax', 'defaultGstPercent', Number(e.target.value))} />
            <Checkbox id="s-tax-on" label="Enable tax calculation" value={settings.tax.enabled} onChange={(e) => patch('tax', 'enabled', e.target.checked)} />
            <Checkbox id="s-inapp" label="Enable in-app notifications" value={settings.notifications.inAppEnabled} onChange={(e) => patch('notifications', 'inAppEnabled', e.target.checked)} />
          </section>
          <div className="flex justify-end"><Button type="submit" size="lg" busy={busy}>Save settings</Button></div>
        </form>
      )}
    </>
  )
}
