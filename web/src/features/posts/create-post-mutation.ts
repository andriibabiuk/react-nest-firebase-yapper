import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ApiError, api } from '@/lib/api'
import { type Post, postQueryKey } from './post-query'
import type { PostValues } from './post-schema'
import { userPostsQueryKey } from './user-posts-query'

export type NewPost = PostValues

export function createPost(post: NewPost): Promise<Post> {
  return api.post<Post>('/posts', post)
}

export function useCreatePost() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createPost,
    onSuccess: (post) => {
      queryClient.setQueryData(postQueryKey(post.id), post)
      void queryClient.invalidateQueries({ queryKey: userPostsQueryKey(post.author.uid) })
    },
  })
}

export function isEmailNotVerifiedError(error: unknown): boolean {
  return error instanceof ApiError && error.code === 'EMAIL_NOT_VERIFIED'
}
