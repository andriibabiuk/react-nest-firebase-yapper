import { api } from '@/lib/api'
import { type PostSaveStatus, saveWithPostImage } from './post-image-upload'
import type { Post } from './post-query'
import type { PostValues } from './post-schema'

type NewPost = PostValues & { imagePath?: string }

type SubmitPostOptions = {
  uid: string
  values: PostValues
  image: Promise<Blob> | null
  signal: AbortSignal
  onStatus: (status: PostSaveStatus) => void
}

export function createPost(post: NewPost): Promise<Post> {
  return api.post<Post>('/posts', post)
}

export function submitPost({ uid, values, image, signal, onStatus }: SubmitPostOptions): Promise<Post> {
  return saveWithPostImage({
    uid,
    image,
    signal,
    onStatus,
    save: (imagePath) => createPost(imagePath ? { ...values, imagePath } : values),
  })
}
