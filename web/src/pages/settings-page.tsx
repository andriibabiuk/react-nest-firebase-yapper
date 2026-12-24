import { DeleteAccountSection } from '@/features/settings/components/delete-account-section'
import { PasswordSection } from '@/features/settings/components/password-section'
import { ProfileSection } from '@/features/settings/components/profile-section'

export function SettingsPage() {
  return (
    <div className="flex flex-col gap-6">
      <title>Settings · Yapper</title>
      <header className="space-y-1">
        <h1 className="font-heading text-2xl font-semibold">Settings</h1>
        <p className="text-muted-foreground">Manage your Yapper account.</p>
      </header>
      <ProfileSection />
      <PasswordSection />
      <DeleteAccountSection />
    </div>
  )
}
