import { cn } from '@/lib/utils'

type CharacterCounterProps = {
  id: string
  count: number
  maxLength: number
}

export function CharacterCounter({ id, count, maxLength }: CharacterCounterProps) {
  return (
    <p
      id={id}
      className={cn(
        'ml-auto shrink-0 text-xs text-muted-foreground tabular-nums',
        count > maxLength && 'text-destructive',
      )}
    >
      {count}/{maxLength}
    </p>
  )
}
