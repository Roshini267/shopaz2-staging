import { ShieldCheck } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { DataTable } from '@/components/common/DataTable'
import { LiveModeNotice } from '@/components/common/LiveModeNotice'
import { Badge, EmptyState, ErrorNote, Skeleton } from '@/components/common/ui'
import { DashHead } from '@/components/layout/DashboardLayout'
import { usePageTitle } from '@/hooks/usePageTitle'
import { adminApi } from '@/services'
import { USE_MOCK } from '@/services/apiClient'
import { dateTime } from '@/utils/format'

export default function AuditLogsPage() {
  usePageTitle('Audit logs')
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(!USE_MOCK)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (USE_MOCK) return
    setLoading(true); setError('')
    try {
      const res = await adminApi.auditLogs({ limit: 50 })
      setRows(res.items || [])
    } catch (e) { setError(e.message) } finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  return (
    <>
      <DashHead title="Audit Logs" text="Read-only record of sensitive administrative, seller, and financial actions." />
      {USE_MOCK ? <LiveModeNotice feature="Audit logs" /> : (
        <>
          <ErrorNote>{error}</ErrorNote>
          {loading ? <Skeleton rows={4} /> : rows.length ? (
            <DataTable
              rows={rows}
              search={(l) => `${l.action} ${l.resourceType} ${l.performedBy?.fullName || ''}`}
              columns={[
                { key: 'action', label: 'Action', render: (l) => <Badge>{l.action}</Badge> },
                { key: 'resourceType', label: 'Resource', render: (l) => `${l.resourceType} ${l.resourceId ? `(${l.resourceId.slice(-6)})` : ''}` },
                { key: 'performedBy', label: 'By', render: (l) => l.performedBy?.fullName || 'System' },
                { key: 'createdAt', label: 'Timestamp', render: (l) => dateTime(l.createdAt) },
              ]}
            />
          ) : <EmptyState icon={ShieldCheck} title="No audit events yet" />}
        </>
      )}
    </>
  )
}
