import { Navigate, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from './AuthProvider'
import { PageLoader } from '@/components/ui/Misc'
import type { Permission } from './rbac'

export function ProtectedRoute({
  children,
  permission,
}: {
  children: ReactNode
  permission?: Permission
}) {
  const { session, loading, can } = useAuth()
  const location = useLocation()

  if (loading) return <PageLoader label="Starting Pulse…" />
  if (!session) return <Navigate to="/login" state={{ from: location }} replace />
  if (permission && !can(permission)) return <Navigate to="/" replace />

  return <>{children}</>
}
