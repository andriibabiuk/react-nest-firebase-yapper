import { queryOptions } from '@tanstack/react-query'
import { api } from '@/lib/api'

export type HealthStatus = {
  status: 'ok'
}

export const healthQuery = queryOptions({
  queryKey: ['health'],
  queryFn: ({ signal }) => api.get<HealthStatus>('/health', { signal }),
})
