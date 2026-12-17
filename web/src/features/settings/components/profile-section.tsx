import { Button } from '@/components/ui/button'
import { FieldError } from '@/components/ui/field'
import { useMe } from '@/features/me/me-query'
import { apiErrorMessage } from '@/lib/api'
import { ProfileForm } from './profile-form'
import { SettingsSection } from './settings-section'

export function ProfileSection() {
  const me = useMe()

  const handleRetry = () => {
    void me.refetch()
  }

  return (
    <SettingsSection id="profile" title="Profile" description="Your name is shown to other people on Yapper.">
      {me.data ? (
        <ProfileForm key={me.data.uid} me={me.data} />
      ) : me.isError ? (
        <div className="flex flex-col items-start gap-3">
          <FieldError>{apiErrorMessage(me.error, 'Could not load your profile. Please try again.')}</FieldError>
          <Button variant="outline" size="sm" onClick={handleRetry} disabled={me.isFetching}>
            {me.isFetching ? 'Retrying...' : 'Try again'}
          </Button>
        </div>
      ) : (
        <p role="status" className="text-sm text-muted-foreground">
          Loading your profile...
        </p>
      )}
    </SettingsSection>
  )
}
