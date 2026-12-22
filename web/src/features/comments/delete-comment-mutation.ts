import { useMutation, useQueryClient } from '@tanstack/react-query'
import { type PostRef, removePostFromCaches } from '@/features/posts/post-cache'
import { isPostNotFoundError } from '@/features/posts/post-query'
import { ApiError, api, apiErrorMessage } from '@/lib/api'
import { removeDeletedComment } from './comment-cache'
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
