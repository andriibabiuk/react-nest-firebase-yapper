import { type InfiniteData, useMutation, useQueryClient } from '@tanstack/react-query'
import { type PostRef, removePostFromCaches } from '@/features/posts/post-cache'
import { isPostNotFoundError } from '@/features/posts/post-query'
import { api } from '@/lib/api'
import { addReplyToCaches, adjustPostCommentsCount } from './comment-cache'
import type { CommentValues } from './comment-schema'
import { type Comment, type CommentPage, postCommentsQueryKey } from './comments-query'

type UseCreateCommentOptions = {
  onPostGone?: (post: PostRef) => void
}

type NewComment = CommentValues & { parentId?: string }

type CreateReplyInput = {
  values: CommentValues
  parentId: string
}

export function createComment(postId: string, values: NewComment): Promise<Comment> {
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
      await adjustPostCommentsCount(queryClient, post.id, 1)
    },
    onError: async (error) => {
      if (!isPostNotFoundError(error)) return
      await removePostFromCaches(queryClient, post)
      onPostGone?.(post)
    },
  })
}

export function useCreateReply(post: PostRef, { onPostGone }: UseCreateCommentOptions = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ values, parentId }: CreateReplyInput) => createComment(post.id, { ...values, parentId }),
    onSuccess: (reply) => addReplyToCaches(queryClient, reply),
    onError: async (error) => {
      if (!isPostNotFoundError(error)) return
      await removePostFromCaches(queryClient, post)
      onPostGone?.(post)
    },
  })
}
