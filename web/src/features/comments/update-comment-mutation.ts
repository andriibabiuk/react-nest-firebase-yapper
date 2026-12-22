import { useMutation, useQueryClient } from '@tanstack/react-query'
import { type PostRef, removePostFromCaches } from '@/features/posts/post-cache'
import { isPostNotFoundError } from '@/features/posts/post-query'
import { api } from '@/lib/api'
import { setCommentInCaches } from './comment-cache'
import type { CommentValues } from './comment-schema'
import type { Comment } from './comments-query'

type UseUpdateCommentOptions = {
  comment: Comment
  post: PostRef
  onPostGone?: (post: PostRef) => void
}

export function updateComment(comment: Comment, values: CommentValues): Promise<Comment> {
  return api.patch<Comment>(
    `/posts/${encodeURIComponent(comment.postId)}/comments/${encodeURIComponent(comment.id)}`,
    values,
  )
}

export function useUpdateComment({ comment, post, onPostGone }: UseUpdateCommentOptions) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (values: CommentValues) => updateComment(comment, values),
    onSuccess: (updated) => setCommentInCaches(queryClient, updated),
    onError: async (error) => {
      if (!isPostNotFoundError(error)) return
      await removePostFromCaches(queryClient, post)
      onPostGone?.(post)
    },
  })
}
