import { type ReactNode } from 'react'
import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router'
import { PageLoader } from '@/components/layout/page-loader'
import { useAuth } from './auth-context'
import { REDIRECT_PARAM, safeRedirectPath, signInPathFrom } from './redirect'

export function RequireAuth() {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return <PageLoader />
  }
  if (!user) {
    return <Navigate to={signInPathFrom(location)} replace />
  }
  return <Outlet />
}

interface GuestOnlyProps {
  holdRedirect?: boolean
  children?: ReactNode
}

export function GuestOnly({ holdRedirect = false, children }: GuestOnlyProps) {
  const { user, loading } = useAuth()
  const [searchParams] = useSearchParams()

  if (loading) {
    return <PageLoader />
  }
  if (user && !holdRedirect) {
    return <Navigate to={safeRedirectPath(searchParams.get(REDIRECT_PARAM))} replace />
  }
  return children ?? <Outlet />
}
