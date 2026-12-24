import { AuthCard } from '@/features/auth/components/auth-card'
import { AuthSwitchLink } from '@/features/auth/components/auth-switch-link'
import { ForgotPasswordForm } from '@/features/auth/components/forgot-password-form'
import { PasswordResetSent } from '@/features/auth/components/password-reset-sent'
import { usePasswordReset } from '@/features/auth/use-password-reset'
import { paths } from '@/lib/paths'

export function ForgotPasswordPage() {
  const reset = usePasswordReset()

  if (reset.sentTo !== null) {
    return (
      <AuthCard title="Check your email" description="Follow the link we sent to choose a new password.">
        <title>Check your email · Yapper</title>
        <PasswordResetSent email={reset.sentTo} reset={reset} />
      </AuthCard>
    )
  }

  return (
    <AuthCard
      title="Reset your password"
      description="Enter the email address you use for Yapper and we'll send you a link to reset your password."
      footer={<AuthSwitchLink prompt="Remembered your password?" label="Back to sign in" to={paths.signIn} />}
    >
      <title>Forgot password · Yapper</title>
      <ForgotPasswordForm reset={reset} />
    </AuthCard>
  )
}
