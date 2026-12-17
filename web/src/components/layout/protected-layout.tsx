import { Outlet } from 'react-router'
import { EmailVerificationBanner } from '@/features/auth/components/email-verification-banner'

export function ProtectedLayout() {
  return (
    <>
      <EmailVerificationBanner />
      <Outlet />
    </>
  )
}
