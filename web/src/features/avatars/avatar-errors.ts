import { StorageError, StorageErrorCode } from 'firebase/storage'
import { ApiError, apiErrorMessage, NETWORK_ERROR_MESSAGE } from '@/lib/api'
import { AvatarImageError } from './avatar-image'
import { AVATAR_MAX_BYTES } from './avatar-policy'

const BYTES_PER_MEGABYTE = 1024 * 1024

const storageCode = (code: StorageErrorCode) => `storage/${code}`

const STORAGE_MESSAGES: Partial<Record<string, string>> = {
  [storageCode(StorageErrorCode.UNAUTHENTICATED)]: 'Your session has expired. Sign in again and retry.',
  [storageCode(StorageErrorCode.UNAUTHORIZED)]:
    'You are not allowed to upload this photo. Sign in again and retry with a different image.',
  [storageCode(StorageErrorCode.QUOTA_EXCEEDED)]: 'Photo storage is full right now. Try again later.',
  [storageCode(StorageErrorCode.RETRY_LIMIT_EXCEEDED)]: NETWORK_ERROR_MESSAGE,
}

export const AVATAR_UPLOAD_CANCELED_MESSAGE = 'Upload canceled.'

export function isAvatarUploadCanceled(error: unknown): boolean {
  if (error instanceof DOMException && error.name === 'AbortError') return true
  return error instanceof StorageError && error.code === storageCode(StorageErrorCode.CANCELED)
}

export function avatarUploadErrorMessage(error: unknown): string {
  if (error instanceof AvatarImageError) return error.message
  if (isAvatarUploadCanceled(error)) return AVATAR_UPLOAD_CANCELED_MESSAGE
  if (error instanceof StorageError) {
    if (!navigator.onLine) return NETWORK_ERROR_MESSAGE
    return STORAGE_MESSAGES[error.code] ?? 'Could not upload your photo. Please try again.'
  }
  if (error instanceof ApiError && error.code === 'VALIDATION_FAILED') {
    return `Your photo was not accepted. Choose a JPEG, PNG or WebP image under ${String(AVATAR_MAX_BYTES / BYTES_PER_MEGABYTE)} MB.`
  }
  return apiErrorMessage(error, 'Could not update your photo. Please try again.')
}

export function avatarRemoveErrorMessage(error: unknown): string {
  return apiErrorMessage(error, 'Could not remove your photo. Please try again.')
}
