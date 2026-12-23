import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { type Post, postQueryKey } from './post-query'
import type { PostPage } from './user-posts-query'

export const FEED_PAGE_SIZE = 10

export const feedQueryKey = ['feed'] as const

export function uniquePosts(pages: PostPage[]): Post[] {
  const seen = new Set<string>()
  return pages
    .flatMap((page) => page.items)
    .filter((post) => {
      if (seen.has(post.id)) return false
      seen.add(post.id)
      return true
    })
}

export function useFeed() {
  const queryClient = useQueryClient()

  return useInfiniteQuery({
    queryKey: feedQueryKey,
    queryFn: async ({ pageParam, signal }) => {
      const params = new URLSearchParams({ limit: String(FEED_PAGE_SIZE) })
      if (pageParam) params.set('cursor', pageParam)
      const page = await api.get<PostPage>(`/posts?${params.toString()}`, { signal })
      for (const post of page.items) queryClient.setQueryData(postQueryKey(post.id), post)
      return page
    },
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  })
}
