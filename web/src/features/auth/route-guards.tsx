import type { ReactNode } from 'react'
import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router'
import { PageLoader } from '@/components/layout/page-loader'
import { paths } from '@/lib/paths'
import { useAuth } from './auth-context'
import { REDIRECT_PARAM, safeRedirectPath, signInPathFrom } from './redirect'

export function RequireAuth() {
  const { user, loading, signInNotice } = useAuth()
  const location = useLocation()

  if (loading) return <PageLoader />
  if (!user) {
    const leftOnPurpose = signInNotice === 'signed-out' || signInNotice === 'account-deleted'
    const signInPath = leftOnPurpose ? paths.signIn : signInPathFrom(location)
    return <Navigate to={signInPath} replace />
  }
  return <Outlet />
}

type GuestOnlyProps = {
  holdRedirect?: boolean
  children?: ReactNode
}

export function GuestOnly({ holdRedirect = false, children }: GuestOnlyProps) {
  const { user, loading } = useAuth()
  const [searchParams] = useSearchParams()

  if (loading) return <PageLoader />
  if (user && !holdRedirect) return <Navigate to={safeRedirectPath(searchParams.get(REDIRECT_PARAM))} replace />
  return children ?? <Outlet />
}
