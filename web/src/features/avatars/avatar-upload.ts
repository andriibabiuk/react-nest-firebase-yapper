import { type Me, updateMe } from '@/features/me/me-query'
import { prepareImage } from '@/features/uploads/prepare-image'
import { deleteStorageFileQuietly, uploadStorageFile } from '@/features/uploads/storage-upload'
import { isRequestRejected } from '@/lib/api'
import { AVATAR_POLICY, avatarStoragePath } from './avatar-policy'

export type AvatarUploadStatus = { phase: 'preparing' } | { phase: 'uploading'; progress: number } | { phase: 'saving' }

type UploadAvatarOptions = {
  uid: string
  file: File
  signal: AbortSignal
  onStatus: (status: AvatarUploadStatus) => void
}

export async function uploadAvatar({ uid, file, signal, onStatus }: UploadAvatarOptions): Promise<Me> {
  onStatus({ phase: 'preparing' })
  const image = await prepareImage(file, AVATAR_POLICY)
  const path = avatarStoragePath(uid)
  onStatus({ phase: 'uploading', progress: 0 })
  await uploadStorageFile(path, image, {
    signal,
    onProgress: (progress) => {
      onStatus({ phase: 'uploading', progress })
    },
  })
  onStatus({ phase: 'saving' })
  try {
    return await updateMe({ photoPath: path })
  } catch (error) {
    if (isRequestRejected(error)) await deleteStorageFileQuietly(path)
    throw error
  }
}
