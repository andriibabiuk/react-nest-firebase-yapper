import { type StorageErrorCodeName, storageErrorCode } from '@/features/storage/storage-errors'
import { NETWORK_ERROR_MESSAGE } from '@/lib/api'
import { ImagePreparationError } from './prepare-image'

export type UploadErrorMessages = {
  unauthorized: string
  quotaExceeded: string
  fallback: string
}

export const UPLOAD_CANCELED_MESSAGE = 'Upload canceled.'

const SESSION_EXPIRED_MESSAGE = 'Your session has expired. Sign in again and retry.'

export function isUploadCanceled(error: unknown): boolean {
  if (error instanceof DOMException && error.name === 'AbortError') return true
  return storageErrorCode(error) === 'storage/canceled'
}

function storageErrorMessage(code: StorageErrorCodeName, messages: UploadErrorMessages): string {
  if (!navigator.onLine) return NETWORK_ERROR_MESSAGE
  switch (code) {
    case 'storage/unauthenticated':
      return SESSION_EXPIRED_MESSAGE
    case 'storage/unauthorized':
      return messages.unauthorized
    case 'storage/quota-exceeded':
      return messages.quotaExceeded
    case 'storage/retry-limit-exceeded':
      return NETWORK_ERROR_MESSAGE
    default:
      return messages.fallback
  }
}

export function uploadErrorMessage(error: unknown, messages: UploadErrorMessages): string | null {
  if (error instanceof ImagePreparationError) return error.message
  if (isUploadCanceled(error)) return UPLOAD_CANCELED_MESSAGE
  const code = storageErrorCode(error)
  return code && storageErrorMessage(code, messages)
}
