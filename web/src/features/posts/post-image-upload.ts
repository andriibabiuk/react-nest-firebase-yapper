import { useRef, useState } from 'react'
import { deleteStorageFileQuietly, uploadStorageFile } from '@/features/uploads/storage-upload'
import { uploadErrorMessage } from '@/features/uploads/upload-errors'
import { apiValidationFields, isRequestRejected } from '@/lib/api'
import { POST_IMAGE_REJECTED_MESSAGE, POST_IMAGE_UPLOAD_MESSAGES, postImageStoragePath } from './post-image-policy'

export type PostSaveStatus = { phase: 'preparing' } | { phase: 'uploading'; progress: number } | { phase: 'saving' }

type SaveWithPostImageOptions<T> = {
  uid: string
  image: Promise<Blob> | null
  signal: AbortSignal
  onStatus: (status: PostSaveStatus) => void
  save: (imagePath: string | null) => Promise<T>
}

async function uploadPostImage(
  uid: string,
  image: Promise<Blob>,
  signal: AbortSignal,
  onStatus: (status: PostSaveStatus) => void,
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

export async function saveWithPostImage<T>({
  uid,
  image,
  signal,
  onStatus,
  save,
}: SaveWithPostImageOptions<T>): Promise<T> {
  const imagePath = image ? await uploadPostImage(uid, image, signal, onStatus) : null
  onStatus({ phase: 'saving' })
  try {
    return await save(imagePath)
  } catch (error) {
    if (imagePath && isRequestRejected(error)) await deleteStorageFileQuietly(imagePath)
    throw error
  }
}

export function usePostSaveControl() {
  const [status, setStatus] = useState<PostSaveStatus | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  const start = (): AbortSignal => {
    const controller = new AbortController()
    abortRef.current = controller
    return controller.signal
  }

  const finish = () => {
    abortRef.current = null
    setStatus(null)
  }

  const cancel = () => {
    abortRef.current?.abort()
  }

  return { status, setStatus, start, finish, cancel }
}

export function saveStatusText(status: PostSaveStatus | null, savingText: string): string {
  if (status?.phase === 'preparing') return 'Preparing image...'
  if (status?.phase === 'uploading') return 'Uploading...'
  return savingText
}

export function uploadProgressPercent(status: PostSaveStatus | null): number | null {
  return status?.phase === 'uploading' ? Math.round(status.progress * 100) : null
}

export function postImageErrorMessage(error: unknown): string | null {
  const uploadMessage = uploadErrorMessage(error, POST_IMAGE_UPLOAD_MESSAGES)
  if (uploadMessage !== null) return uploadMessage
  if (apiValidationFields(error).includes('imagePath')) return POST_IMAGE_REJECTED_MESSAGE
  return null
}
