import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'

/** Renders child routes only for admins; everyone else is sent back to their dashboard. */
export function AdminRoute() {
  const { user } = useAuth()

  if (!user || user.role !== 'admin') {
    return <Navigate to="/dashboard" replace />
  }

  return <Outlet />
}
