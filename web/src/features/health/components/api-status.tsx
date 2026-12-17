import { useQuery } from '@tanstack/react-query'
import { cn } from '@/lib/utils'
import { healthQuery } from '../health-query'

export function ApiStatus() {
  const { status, error } = useQuery(healthQuery)

  const label = status === 'pending' ? 'checking...' : status === 'success' ? 'ok' : `error (${error.message})`

  return (
    <p className="flex items-center gap-2 text-sm text-muted-foreground" data-testid="api-status" data-status={status}>
      <span
        className={cn(
          'size-2 rounded-full',
          status === 'pending' && 'bg-muted-foreground/50',
          status === 'success' && 'bg-emerald-500',
          status === 'error' && 'bg-destructive',
        )}
      />
      API: {label}
    </p>
  )
}
