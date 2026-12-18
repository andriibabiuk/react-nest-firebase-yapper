import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { type Post, postQueryKey } from './post-query'

export const USER_POSTS_PAGE_SIZE = 10

export type PostPage = {
  items: Post[]
  nextCursor: string | null
}

export function userPostsQueryKey(userId: string) {
  return ['users', userId, 'posts'] as const
}

export function useUserPosts(userId: string) {
  const queryClient = useQueryClient()

  return useInfiniteQuery({
    queryKey: userPostsQueryKey(userId),
    queryFn: async ({ pageParam, signal }) => {
      const params = new URLSearchParams({ limit: String(USER_POSTS_PAGE_SIZE) })
      if (pageParam) params.set('cursor', pageParam)
      const page = await api.get<PostPage>(`/users/${encodeURIComponent(userId)}/posts?${params.toString()}`, {
        signal,
      })
      for (const post of page.items) queryClient.setQueryData(postQueryKey(post.id), post)
      return page
    },
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  })
}
