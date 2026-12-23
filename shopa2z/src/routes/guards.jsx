import { Lock } from 'lucide-react'
import { Navigate, useLocation } from 'react-router-dom'
import { Button } from '@/components/common/Button'
import { EmptyState, Skeleton } from '@/components/common/ui'
import { useAuth } from '@/context/AuthContext'
import { ROLES } from '@/utils/roles'

/** Simulated permissions. A real API must check the role on every request too. */
export function RequireRole({ roles, children }) {
  const { user, ready } = useAuth()
  const loc = useLocation()
  if (!ready) return <div className="wrap py-10"><Skeleton /></div>
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname + loc.search }} />
  if (roles && !roles.includes(user.role)) {
    return <div className="wrap py-14"><EmptyState heading="h1" icon={Lock} title={`This area is for ${roles.map((r) => ROLES[r].label.toLowerCase()).join(' and ')} accounts`} text={`You are logged in as ${user.name} (${ROLES[user.role].label}).`} action={<div className="flex flex-wrap justify-center gap-3"><Button to={ROLES[user.role].home}>Go to my dashboard</Button><Button variant="outline" to="/logout">Switch account</Button></div>} /></div>
  }
  return children
}
