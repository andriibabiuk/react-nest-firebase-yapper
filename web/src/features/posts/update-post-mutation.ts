import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { setPostInCaches } from './post-cache'
import { type PostSaveStatus, saveWithPostImage, usePostSaveControl } from './post-image-upload'
import type { Post } from './post-query'
import type { PostValues } from './post-schema'

export type PostChanges = Partial<PostValues> & { imagePath?: string | null }

type UpdatePostInput = {
  post: Post
  changes: Partial<PostValues>
  image: Promise<Blob> | null
  removeImage: boolean
}

type SavePostChangesOptions = UpdatePostInput & {
  signal: AbortSignal
  onStatus: (status: PostSaveStatus) => void
}

export function updatePost(id: string, changes: PostChanges): Promise<Post> {
  return api.patch<Post>(`/posts/${encodeURIComponent(id)}`, changes)
}

function savePostChanges({ post, changes, image, removeImage, signal, onStatus }: SavePostChangesOptions) {
  return saveWithPostImage({
    uid: post.author.uid,
    image,
    signal,
    onStatus,
    save: (imagePath) => {
      if (imagePath) return updatePost(post.id, { ...changes, imagePath })
      return updatePost(post.id, removeImage ? { ...changes, imagePath: null } : changes)
    },
  })
}

export function useUpdatePost() {
  const queryClient = useQueryClient()
  const control = usePostSaveControl()

  const mutation = useMutation({
    mutationFn: (input: UpdatePostInput) =>
      savePostChanges({ ...input, signal: control.start(), onStatus: control.setStatus }),
    onSuccess: (post) => setPostInCaches(queryClient, post),
    onSettled: control.finish,
  })

  return { ...mutation, status: control.status, cancel: control.cancel }
}
