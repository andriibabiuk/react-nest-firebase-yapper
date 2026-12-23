import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/auth-context'
import { DeleteAccountDialog } from '@/features/auth/components/delete-account-dialog'
import { SettingsSection } from './settings-section'

export function DeleteAccountSection() {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)

  const handleOpen = () => {
    setOpen(true)
  }

  if (!user) return null
  return (
    <SettingsSection
      id="delete-account"
      title="Delete account"
      description="Permanently deletes your profile, posts, comments, reactions and uploaded images. This cannot be undone."
      tone="danger"
    >
      <Button variant="destructive" onClick={handleOpen}>
        Delete account
      </Button>
      <DeleteAccountDialog key={user.uid} user={user} open={open} onOpenChange={setOpen} />
    </SettingsSection>
  )
}
