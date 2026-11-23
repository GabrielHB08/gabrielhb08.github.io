import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '../lib/auth'

/** Sends logged-out visitors to /login, then back to where they were going. */
export default function RequireAuth() {
  const { session, loading } = useAuth()
  const location = useLocation()

  if (loading) return null
  if (!session) {
    const from = location.pathname + location.search
    return <Navigate to="/login" replace state={{ from }} />
  }
  return <Outlet />
}
