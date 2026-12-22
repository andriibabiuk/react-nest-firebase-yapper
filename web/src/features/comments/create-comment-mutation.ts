import { type InfiniteData, useMutation, useQueryClient } from '@tanstack/react-query'
import { type PostRef, removePostFromCaches, updatePostInCaches } from '@/features/posts/post-cache'
import { isPostNotFoundError } from '@/features/posts/post-query'
import { api } from '@/lib/api'
import type { CommentValues } from './comment-schema'
import { type Comment, type CommentPage, postCommentsQueryKey } from './comments-query'

type UseCreateCommentOptions = {
  onPostGone?: (post: PostRef) => void
}

export function createComment(postId: string, values: CommentValues): Promise<Comment> {
  return api.post<Comment>(`/posts/${encodeURIComponent(postId)}/comments`, values)
}

function withNewComment(data: InfiniteData<CommentPage> | undefined, comment: Comment) {
  if (!data || data.pages.length === 0) return data
  const [first, ...rest] = data.pages
  const items = [comment, ...first.items.filter((item) => item.id !== comment.id)]
  return { ...data, pages: [{ ...first, items }, ...rest] }
}

export function useCreateComment(post: PostRef, { onPostGone }: UseCreateCommentOptions = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (values: CommentValues) => createComment(post.id, values),
    onSuccess: async (comment) => {
      queryClient.setQueryData<InfiniteData<CommentPage>>(postCommentsQueryKey(post.id), (data) =>
        withNewComment(data, comment),
      )
      await updatePostInCaches(queryClient, post.id, (current) => ({
        ...current,
        commentsCount: current.commentsCount + 1,
      }))
    },
    onError: async (error) => {
      if (!isPostNotFoundError(error)) return
      await removePostFromCaches(queryClient, post)
      onPostGone?.(post)
    },
  })
}
