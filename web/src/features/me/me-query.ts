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

export type MeChanges = Partial<Pick<Me, 'firstName' | 'lastName'>>

export function meQueryKey(uid: string | null) {
  return ['me', uid] as const
}

export function updateMe(changes: MeChanges): Promise<Me> {
  return api.patch<Me>('/me', changes)
}

export function useMe() {
  const { user } = useAuth()
  return useQuery({
    queryKey: meQueryKey(user?.uid ?? null),
    queryFn: ({ signal }) => api.get<Me>('/me', { signal }),
    enabled: user !== null,
  })
}
