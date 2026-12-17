import { type QueryClient, useQuery } from '@tanstack/react-query'
import { ApiError, api } from '@/lib/api'

export type PublicUser = {
  uid: string
  firstName: string
  lastName: string
  photoPath: string | null
  providerPhotoUrl: string | null
  createdAt: string
}

export function userQueryKey(id: string) {
  return ['users', id] as const
}

export function useUser(id: string) {
  return useQuery({
    queryKey: userQueryKey(id),
    queryFn: ({ signal }) => api.get<PublicUser>(`/users/${encodeURIComponent(id)}`, { signal }),
  })
}

export async function setUserQueryData(queryClient: QueryClient, user: PublicUser): Promise<void> {
  const queryKey = userQueryKey(user.uid)
  await queryClient.cancelQueries({ queryKey })
  queryClient.setQueryData(queryKey, user)
}

export function isUserNotFoundError(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false
  return error.code === 'USER_NOT_FOUND' || error.code === 'VALIDATION_FAILED'
}
