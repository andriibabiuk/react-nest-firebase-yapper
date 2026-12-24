import { Button } from '@/components/ui/button'
import { UploadProgressBar } from '@/features/uploads/components/upload-progress-bar'
import { cn } from '@/lib/utils'

type PostUploadProgressProps = {
  progress: number
  onCancel: () => void
  className?: string
}

export function PostUploadProgress({ progress, onCancel, className }: PostUploadProgressProps) {
  return (
    <div className={cn('flex min-w-0 flex-1 items-center gap-3', className)}>
      <UploadProgressBar progress={progress} label="Image upload" />
      <span className="shrink-0 text-sm text-muted-foreground tabular-nums">{progress}%</span>
      <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
        Cancel
      </Button>
    </div>
  )
}
