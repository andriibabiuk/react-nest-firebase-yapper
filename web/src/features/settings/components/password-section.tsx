import { useAuth } from '@/features/auth/auth-context'
import { PasswordChangeForm } from '@/features/auth/components/password-change-form'
import { hasPasswordProvider } from '@/features/auth/auth-providers'
import { SettingsSection } from './settings-section'

export function PasswordSection() {
  const { user } = useAuth()

  if (!user) return null
  if (!hasPasswordProvider(user)) {
    return (
      <SettingsSection id="password" title="Password" description="How you sign in to Yapper.">
        <p className="text-sm text-muted-foreground">
          You sign in with Google, so there is no Yapper password to change. Manage your password in your Google
          account.
        </p>
      </SettingsSection>
    )
  }

  return (
    <SettingsSection id="password" title="Password" description="Change the password you use to sign in.">
      <PasswordChangeForm key={user.uid} user={user} />
    </SettingsSection>
  )
}
