import { useQuery } from '@tanstack/react-query'
import type { PublicUser } from '@/features/users/user-query'
import { ApiError, api } from '@/lib/api'

export type PostAuthor = Pick<PublicUser, 'uid' | 'firstName' | 'lastName' | 'photoPath' | 'providerPhotoUrl'>

export type Post = {
  id: string
  author: PostAuthor
  title: string
  text: string
  imagePath: string | null
  likesCount: number
  dislikesCount: number
  commentsCount: number
  createdAt: string
  updatedAt: string
}

export function postQueryKey(id: string) {
  return ['posts', id] as const
}

export function usePost(id: string) {
  return useQuery({
    queryKey: postQueryKey(id),
    queryFn: ({ signal }) => api.get<Post>(`/posts/${encodeURIComponent(id)}`, { signal }),
  })
}

export function isPostNotFoundError(error: unknown): boolean {
  return error instanceof ApiError && error.code === 'POST_NOT_FOUND'
}
