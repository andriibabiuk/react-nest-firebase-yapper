type UploadProgressBarProps = {
  progress: number
  label: string
}

export function UploadProgressBar({ progress, label }: UploadProgressBarProps) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={progress}
      className="h-1.5 w-full max-w-60 overflow-hidden rounded-full bg-muted"
    >
      <div className="h-full bg-primary transition-[width]" style={{ width: `${String(progress)}%` }} />
    </div>
  )
}
