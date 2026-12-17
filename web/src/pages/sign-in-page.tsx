import { AuthCard } from '@/features/auth/auth-card'
import { AuthSwitchLink } from '@/features/auth/auth-switch-link'
import { SignInForm } from '@/features/auth/sign-in-form'
import { paths } from '@/lib/paths'

export function SignInPage() {
  return (
    <AuthCard
      title="Sign in"
      description="Use your email and password to sign in to Yapper."
      footer={<AuthSwitchLink prompt="New to Yapper?" label="Create an account" to={paths.signUp} />}
    >
      <SignInForm />
    </AuthCard>
  )
}
