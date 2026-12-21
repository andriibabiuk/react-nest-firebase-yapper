import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type PostUploadProgressProps = {
  progress: number
  onCancel: () => void
  className?: string
}

export function PostUploadProgress({ progress, onCancel, className }: PostUploadProgressProps) {
  return (
    <div className={cn('flex min-w-0 flex-1 items-center gap-3', className)}>
      <div
        role="progressbar"
        aria-label="Image upload"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        className="h-1.5 w-full max-w-60 overflow-hidden rounded-full bg-muted"
      >
        <div className="h-full bg-primary transition-[width]" style={{ width: `${String(progress)}%` }} />
      </div>
      <span className="shrink-0 text-sm text-muted-foreground tabular-nums">{progress}%</span>
      <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
        Cancel
      </Button>
    </div>
  )
}
