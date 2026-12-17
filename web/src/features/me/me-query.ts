import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/features/auth/auth-context'
import { api } from '@/lib/api'

export interface Me {
  uid: string
  firstName: string
  lastName: string
  photoPath: string | null
  createdAt: string
  updatedAt: string
  email: string | null
  emailVerified: boolean
}

export function useMe() {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['me', user?.uid ?? null],
    queryFn: ({ signal }) => api.get<Me>('/me', { signal }),
    enabled: user !== null,
  })
}
