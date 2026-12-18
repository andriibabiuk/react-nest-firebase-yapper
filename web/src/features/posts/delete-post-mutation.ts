import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { type PostRef, removePostFromCaches } from './post-cache'
import { isPostNotFoundError } from './post-query'

export type DeletedPost = PostRef

type UseDeletePostOptions = {
  onDeleted?: (post: DeletedPost) => void
}

export async function deletePost(post: DeletedPost): Promise<DeletedPost> {
  try {
    await api.del(`/posts/${encodeURIComponent(post.id)}`)
  } catch (error) {
    if (!isPostNotFoundError(error)) throw error
  }
  return post
}

export function useDeletePost({ onDeleted }: UseDeletePostOptions = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deletePost,
    onSuccess: async (post) => {
      await removePostFromCaches(queryClient, post)
      onDeleted?.(post)
    },
  })
}
