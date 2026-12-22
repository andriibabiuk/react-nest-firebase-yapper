import { type QueryClient, useMutation, useQueryClient } from '@tanstack/react-query'
import { type PostRef, removePostFromCaches, updatePostInCaches } from '@/features/posts/post-cache'
import { isPostNotFoundError } from '@/features/posts/post-query'
import { ApiError, api, apiErrorMessage } from '@/lib/api'
import { removeCommentFromCaches } from './comment-cache'
import { type Comment, isCommentNotFoundError } from './comments-query'

type UseDeleteCommentOptions = {
  post: PostRef
  onPostGone?: (post: PostRef) => void
}

export async function deleteComment(comment: Comment): Promise<Comment> {
  try {
    await api.del(`/posts/${encodeURIComponent(comment.postId)}/comments/${encodeURIComponent(comment.id)}`)
  } catch (error) {
    if (!isCommentNotFoundError(error)) throw error
  }
  return comment
}

export async function removeDeletedComment(queryClient: QueryClient, comment: Comment): Promise<void> {
  const removed = 1 + comment.repliesCount
  await Promise.all([
    removeCommentFromCaches(queryClient, comment),
    updatePostInCaches(queryClient, comment.postId, (current) => ({
      ...current,
      commentsCount: Math.max(current.commentsCount - removed, 0),
    })),
  ])
}

export function deleteCommentErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.code === 'CONFLICT') return error.message
  return apiErrorMessage(error, 'Could not delete this comment. Please try again.')
}

export function useDeleteComment({ post, onPostGone }: UseDeleteCommentOptions) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteComment,
    onSuccess: (comment) => removeDeletedComment(queryClient, comment),
    onError: async (error) => {
      if (!isPostNotFoundError(error)) return
      await removePostFromCaches(queryClient, post)
      onPostGone?.(post)
    },
  })
}
