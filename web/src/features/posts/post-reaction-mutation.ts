import { useIsMutating, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { type PostRef, removePostFromCaches, setPostInCaches } from './post-cache'
import { type Post, type ReactionType, fetchPost, isPostNotFoundError } from './post-query'

export function postReactionMutationKey(id: string) {
  return ['posts', id, 'reaction'] as const
}

export async function savePostReaction(id: string, type: ReactionType | null): Promise<Post> {
  const path = `/posts/${encodeURIComponent(id)}/reaction`
  if (type) return api.put<Post>(path, { type })
  await api.del(path)
  return fetchPost(id)
}

export function usePostReaction(post: PostRef) {
  const queryClient = useQueryClient()
  const mutationKey = postReactionMutationKey(post.id)
  const pendingCount = useIsMutating({ mutationKey })

  const mutation = useMutation({
    mutationKey,
    mutationFn: (type: ReactionType | null) => savePostReaction(post.id, type),
    onSuccess: (updated) => setPostInCaches(queryClient, updated),
    onError: async (error) => {
      if (isPostNotFoundError(error)) await removePostFromCaches(queryClient, post)
    },
  })

  return { ...mutation, isPending: pendingCount > 0 }
}
