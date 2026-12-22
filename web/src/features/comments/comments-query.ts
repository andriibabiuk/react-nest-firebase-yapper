import { useInfiniteQuery } from '@tanstack/react-query'
import { type PostAuthor, postQueryKey } from '@/features/posts/post-query'
import { ApiError, api } from '@/lib/api'

export const POST_COMMENTS_PAGE_SIZE = 20

export type Comment = {
  id: string
  postId: string
  parentId: string | null
  author: PostAuthor
  text: string
  repliesCount: number
  createdAt: string
  updatedAt: string
}

export type CommentPage = {
  items: Comment[]
  nextCursor: string | null
}

export function postCommentsQueryKey(postId: string) {
  return [...postQueryKey(postId), 'comments'] as const
}

export function usePostComments(postId: string) {
  return useInfiniteQuery({
    queryKey: postCommentsQueryKey(postId),
    queryFn: ({ pageParam, signal }) => {
      const params = new URLSearchParams({ limit: String(POST_COMMENTS_PAGE_SIZE) })
      if (pageParam) params.set('cursor', pageParam)
      return api.get<CommentPage>(`/posts/${encodeURIComponent(postId)}/comments?${params.toString()}`, { signal })
    },
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  })
}

export function isCommentNotFoundError(error: unknown): boolean {
  return error instanceof ApiError && error.code === 'COMMENT_NOT_FOUND'
}
