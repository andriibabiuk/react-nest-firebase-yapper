import { UploadIcon } from 'lucide-react'
import { type ChangeEvent, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { FieldError } from '@/components/ui/field'
import { avatarRemoveErrorMessage, avatarUploadErrorMessage } from '@/features/avatars/avatar-errors'
import { AVATAR_FILE_ACCEPT } from '@/features/avatars/avatar-policy'
import type { AvatarUploadStatus } from '@/features/avatars/avatar-upload'
import { UserAvatar } from '@/features/avatars/components/user-avatar'
import { useAvatarUpload } from '@/features/avatars/use-avatar-upload'
import { isUploadCanceled, UPLOAD_CANCELED_MESSAGE } from '@/features/uploads/upload-errors'
import { type Me, useUpdateMe } from '@/features/me/me-query'

function uploadStatusText(status: AvatarUploadStatus): string {
  if (status.phase === 'preparing') return 'Preparing photo...'
  if (status.phase === 'saving') return 'Saving photo...'
  return `Uploading... ${String(Math.round(status.progress * 100))}%`
}

type AvatarFieldProps = {
  me: Me
}

export function AvatarField({ me }: AvatarFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const upload = useAvatarUpload()
  const remove = useUpdateMe()
  const busy = upload.isPending || remove.isPending
  const uploadProgress = upload.status?.phase === 'uploading' ? Math.round(upload.status.progress * 100) : null

  const handleChoose = () => {
    inputRef.current?.click()
  }

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    remove.reset()
    upload.mutate({ uid: me.uid, file })
  }

  const handleRemove = () => {
    upload.reset()
    remove.mutate({ photoPath: null })
  }

  const handleCancel = () => {
    upload.cancel()
  }

  const statusText = upload.status
    ? uploadStatusText(upload.status)
    : remove.isPending
      ? 'Removing photo...'
      : upload.isSuccess
        ? 'Photo updated.'
        : remove.isSuccess
          ? 'Photo removed.'
          : upload.isError && isUploadCanceled(upload.error)
            ? UPLOAD_CANCELED_MESSAGE
            : null

  const errorText =
    upload.isError && !isUploadCanceled(upload.error)
      ? avatarUploadErrorMessage(upload.error)
      : remove.isError
        ? avatarRemoveErrorMessage(remove.error)
        : null

  return (
    <div className="flex flex-wrap items-center gap-4">
      <UserAvatar
        photoPath={me.photoPath}
        providerPhotoUrl={me.providerPhotoUrl}
        firstName={me.firstName}
        lastName={me.lastName}
        className="size-20 *:data-[slot=avatar-fallback]:text-2xl"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={handleChoose} disabled={busy}>
            <UploadIcon aria-hidden />
            Upload photo
          </Button>
          {(me.photoPath ?? me.providerPhotoUrl) && (
            <Button type="button" variant="ghost" size="sm" onClick={handleRemove} disabled={busy}>
              Remove photo
            </Button>
          )}
          {uploadProgress !== null && (
            <Button type="button" variant="ghost" size="sm" onClick={handleCancel}>
              Cancel upload
            </Button>
          )}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept={AVATAR_FILE_ACCEPT}
          onChange={handleFileChange}
          disabled={busy}
          hidden
        />
        {uploadProgress !== null && (
          <div
            role="progressbar"
            aria-label="Photo upload"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={uploadProgress}
            className="h-1.5 w-full max-w-60 overflow-hidden rounded-full bg-muted"
          >
            <div className="h-full bg-primary transition-[width]" style={{ width: `${String(uploadProgress)}%` }} />
          </div>
        )}
        <p role="status" className="text-sm text-muted-foreground empty:hidden">
          {statusText}
        </p>
        {errorText && <FieldError>{errorText}</FieldError>}
        <p className="text-xs text-muted-foreground">JPEG, PNG or WebP. It is cropped to a square.</p>
      </div>
    </div>
  )
}
