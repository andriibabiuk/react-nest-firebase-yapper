import { deleteStorageFileQuietly, uploadStorageFile } from '@/features/uploads/storage-upload'
import { api } from '@/lib/api'
import { postImageStoragePath } from './post-image-policy'
import type { Post } from './post-query'
import type { PostValues } from './post-schema'

export type PostSubmitStatus = { phase: 'preparing' } | { phase: 'uploading'; progress: number } | { phase: 'posting' }

type NewPost = PostValues & { imagePath?: string }

type SubmitPostOptions = {
  uid: string
  values: PostValues
  image: Promise<Blob> | null
  signal: AbortSignal
  onStatus: (status: PostSubmitStatus) => void
}

export function createPost(post: NewPost): Promise<Post> {
  return api.post<Post>('/posts', post)
}

async function uploadPostImage(
  uid: string,
  image: Promise<Blob>,
  signal: AbortSignal,
  onStatus: (status: PostSubmitStatus) => void,
): Promise<string> {
  onStatus({ phase: 'preparing' })
  const blob = await image
  signal.throwIfAborted()
  const path = postImageStoragePath(uid)
  onStatus({ phase: 'uploading', progress: 0 })
  await uploadStorageFile(path, blob, {
    signal,
    onProgress: (progress) => {
      onStatus({ phase: 'uploading', progress })
    },
  })
  return path
}

export async function submitPost({ uid, values, image, signal, onStatus }: SubmitPostOptions): Promise<Post> {
  const imagePath = image ? await uploadPostImage(uid, image, signal, onStatus) : null
  onStatus({ phase: 'posting' })
  try {
    return await createPost(imagePath ? { ...values, imagePath } : values)
  } catch (error) {
    if (imagePath) await deleteStorageFileQuietly(imagePath)
    throw error
  }
}
