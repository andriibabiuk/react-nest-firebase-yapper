import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { setPostInCaches } from './post-cache'
import type { Post } from './post-query'
import type { PostValues } from './post-schema'

export type PostChanges = Partial<PostValues>

type UpdatePostInput = {
  id: string
  changes: PostChanges
}

export function updatePost({ id, changes }: UpdatePostInput): Promise<Post> {
  return api.patch<Post>(`/posts/${encodeURIComponent(id)}`, changes)
}

export function useUpdatePost() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updatePost,
    onSuccess: (post) => setPostInCaches(queryClient, post),
  })
}
