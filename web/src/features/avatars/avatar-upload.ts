import { type Me, updateMe } from '@/features/me/me-query'
import { prepareAvatarImage } from './avatar-image'
import { avatarStoragePath } from './avatar-policy'
import { deleteAvatarFile, uploadAvatarFile } from './avatar-storage'

export type AvatarUploadStatus = { phase: 'preparing' } | { phase: 'uploading'; progress: number } | { phase: 'saving' }

type UploadAvatarOptions = {
  uid: string
  file: File
  signal: AbortSignal
  onStatus: (status: AvatarUploadStatus) => void
}

export async function uploadAvatar({ uid, file, signal, onStatus }: UploadAvatarOptions): Promise<Me> {
  onStatus({ phase: 'preparing' })
  const image = await prepareAvatarImage(file)
  const path = avatarStoragePath(uid)
  onStatus({ phase: 'uploading', progress: 0 })
  await uploadAvatarFile(path, image, {
    signal,
    onProgress: (progress) => {
      onStatus({ phase: 'uploading', progress })
    },
  })
  onStatus({ phase: 'saving' })
  try {
    return await updateMe({ photoPath: path })
  } catch (error) {
    await deleteAvatarFile(path)
    throw error
  }
}
