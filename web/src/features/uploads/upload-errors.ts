import { StorageError, StorageErrorCode } from 'firebase/storage'
import { NETWORK_ERROR_MESSAGE } from '@/lib/api'
import { ImagePreparationError } from './prepare-image'

export type UploadErrorMessages = {
  unauthorized: string
  quotaExceeded: string
  fallback: string
}

export const UPLOAD_CANCELED_MESSAGE = 'Upload canceled.'

const SESSION_EXPIRED_MESSAGE = 'Your session has expired. Sign in again and retry.'

const storageCode = (code: StorageErrorCode) => `storage/${code}`

export function isUploadCanceled(error: unknown): boolean {
  if (error instanceof DOMException && error.name === 'AbortError') return true
  return error instanceof StorageError && error.code === storageCode(StorageErrorCode.CANCELED)
}

function storageErrorMessage(error: StorageError, messages: UploadErrorMessages): string {
  if (!navigator.onLine) return NETWORK_ERROR_MESSAGE
  switch (error.code) {
    case storageCode(StorageErrorCode.UNAUTHENTICATED):
      return SESSION_EXPIRED_MESSAGE
    case storageCode(StorageErrorCode.UNAUTHORIZED):
      return messages.unauthorized
    case storageCode(StorageErrorCode.QUOTA_EXCEEDED):
      return messages.quotaExceeded
    case storageCode(StorageErrorCode.RETRY_LIMIT_EXCEEDED):
      return NETWORK_ERROR_MESSAGE
    default:
      return messages.fallback
  }
}

export function uploadErrorMessage(error: unknown, messages: UploadErrorMessages): string | null {
  if (error instanceof ImagePreparationError) return error.message
  if (isUploadCanceled(error)) return UPLOAD_CANCELED_MESSAGE
  if (error instanceof StorageError) return storageErrorMessage(error, messages)
  return null
}
