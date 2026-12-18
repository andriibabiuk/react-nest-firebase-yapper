import { XIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FieldError } from '@/components/ui/field'
import type { PostImageAttachment } from '../use-post-image'

type PostImagePreviewProps = {
  attachment: PostImageAttachment | null
  error: string | null
  onRemove: () => void
}

export function PostImagePreview({ attachment, error, onRemove }: PostImagePreviewProps) {
  if (!attachment && !error) return null

  return (
    <div className="flex flex-col gap-2">
      {attachment && (
        <div className="relative overflow-hidden rounded-lg bg-muted">
          {attachment.previewUrl ? (
            <img src={attachment.previewUrl} alt="Selected image" className="max-h-80 w-full object-contain" />
          ) : (
            <p
              role="status"
              className="flex h-40 animate-pulse items-center justify-center text-sm text-muted-foreground"
            >
              Preparing image...
            </p>
          )}
          <Button
            type="button"
            variant="secondary"
            size="icon-sm"
            aria-label="Remove image"
            title="Remove image"
            onClick={onRemove}
            className="absolute top-2 right-2"
          >
            <XIcon aria-hidden />
          </Button>
        </div>
      )}
      {error && <FieldError>{error}</FieldError>}
    </div>
  )
}
