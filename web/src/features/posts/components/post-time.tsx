import { useNow } from '@/hooks/use-now'
import { fullDateLabel, relativeTimeLabel } from '@/lib/relative-time'

type PostTimeProps = {
  createdAt: string
  updatedAt: string
}

export function PostTime({ createdAt, updatedAt }: PostTimeProps) {
  const now = useNow()
  const relative = relativeTimeLabel(createdAt, now)
  const editedAt = updatedAt !== createdAt ? fullDateLabel(updatedAt) : null

  return (
    <p className="h-4 text-xs leading-4 text-muted-foreground">
      {relative && (
        <time dateTime={createdAt} title={fullDateLabel(createdAt) ?? undefined}>
          {relative}
        </time>
      )}
      {editedAt && (
        <>
          <span aria-hidden> · </span>
          <span title={`Edited ${editedAt}`}>edited</span>
        </>
      )}
    </p>
  )
}
