import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { postQueryKey } from './post-query'
import type { PostPage } from './user-posts-query'

export const SEARCH_PAGE_SIZE = 10
export const SEARCH_QUERY_MAX_LENGTH = 100

export function normalizeSearchQuery(value: string): string {
  return Array.from(value.trim()).slice(0, SEARCH_QUERY_MAX_LENGTH).join('').trim()
}

export function searchQueryKey(q: string) {
  return ['search', q] as const
}

export function usePostSearch(q: string) {
  const queryClient = useQueryClient()

  return useInfiniteQuery({
    queryKey: searchQueryKey(q),
    queryFn: async ({ pageParam, signal }) => {
      const params = new URLSearchParams({ q, limit: String(SEARCH_PAGE_SIZE) })
      if (pageParam) params.set('cursor', pageParam)
      const page = await api.get<PostPage>(`/posts/search?${params.toString()}`, { signal })
      for (const post of page.items) queryClient.setQueryData(postQueryKey(post.id), post)
      return page
    },
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    enabled: q !== '',
  })
}
