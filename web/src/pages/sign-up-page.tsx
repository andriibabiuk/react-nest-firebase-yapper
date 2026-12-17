import { AuthCard } from '@/features/auth/auth-card'
import { AuthSwitchLink } from '@/features/auth/auth-switch-link'
import { GuestOnly } from '@/features/auth/route-guards'
import { SignUpForm } from '@/features/auth/sign-up-form'
import { SignUpIncomplete } from '@/features/auth/sign-up-incomplete'
import { useSignUp } from '@/features/auth/use-sign-up'
import { paths } from '@/lib/paths'

export function SignUpPage() {
  const signUp = useSignUp()

  return (
    <GuestOnly holdRedirect={signUp.holdRedirect}>
      {signUp.stage === 'incomplete' ? (
        <AuthCard title="Almost there" description="Finish setting up your Yapper account.">
          <SignUpIncomplete
            failures={signUp.failures}
            retrying={signUp.retrying}
            onRetry={() => void signUp.retry()}
            onContinue={signUp.skip}
          />
        </AuthCard>
      ) : (
        <AuthCard
          title="Create an account"
          description="Join Yapper with your name, email and a password."
          footer={<AuthSwitchLink prompt="Already have an account?" label="Sign in" to={paths.signIn} />}
        >
          <SignUpForm onSignUp={signUp.signUp} />
        </AuthCard>
      )}
    </GuestOnly>
  )
}
