import { type QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/features/auth/auth-context'
import { setAuthorInPostsAndComments } from '@/features/posts/post-cache'
import { setUserQueryData } from '@/features/users/user-query'
import { api } from '@/lib/api'

export type Me = {
  uid: string
  firstName: string
  lastName: string
  photoPath: string | null
  providerPhotoUrl: string | null
  createdAt: string
  updatedAt: string
  email: string | null
  emailVerified: boolean
}

export type MeChanges = Partial<Pick<Me, 'firstName' | 'lastName' | 'photoPath'>>

export function meQueryKey(uid: string | null) {
  return ['me', uid] as const
}

export function updateMe(changes: MeChanges): Promise<Me> {
  return api.patch<Me>('/me', changes)
}

export function deleteMe(): Promise<void> {
  return api.del('/me', { endSessionOnUnauthorized: false })
}

export async function setMeQueryData(queryClient: QueryClient, me: Me): Promise<void> {
  const queryKey = meQueryKey(me.uid)
  await queryClient.cancelQueries({ queryKey })
  queryClient.setQueryData(queryKey, me)
  const { uid, firstName, lastName, photoPath, providerPhotoUrl, createdAt } = me
  await setUserQueryData(queryClient, { uid, firstName, lastName, photoPath, providerPhotoUrl, createdAt })
  await setAuthorInPostsAndComments(queryClient, { uid, firstName, lastName, photoPath, providerPhotoUrl })
}

export function useMe() {
  const { user } = useAuth()
  return useQuery({
    queryKey: meQueryKey(user?.uid ?? null),
    queryFn: ({ signal }) => api.get<Me>('/me', { signal }),
    enabled: user !== null,
  })
}

export function useUpdateMe() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateMe,
    onSuccess: (me) => setMeQueryData(queryClient, me),
  })
}
