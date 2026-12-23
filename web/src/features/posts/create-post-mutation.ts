import { useMutation, useQueryClient } from '@tanstack/react-query'
import { addPostToFeed } from './post-cache'
import { usePostSaveControl } from './post-image-upload'
import { postQueryKey } from './post-query'
import type { PostValues } from './post-schema'
import { submitPost } from './submit-post'
import { userPostsQueryKey } from './user-posts-query'

type CreatePostInput = {
  uid: string
  values: PostValues
  image: Promise<Blob> | null
}

export function useCreatePost() {
  const queryClient = useQueryClient()
  const control = usePostSaveControl()

  const mutation = useMutation({
    mutationFn: ({ uid, values, image }: CreatePostInput) =>
      submitPost({ uid, values, image, signal: control.start(), onStatus: control.setStatus }),
    onSuccess: async (post) => {
      queryClient.setQueryData(postQueryKey(post.id), post)
      void queryClient.invalidateQueries({ queryKey: userPostsQueryKey(post.author.uid) })
      await addPostToFeed(queryClient, post)
    },
    onSettled: control.finish,
  })

  return { ...mutation, status: control.status, cancel: control.cancel }
}
