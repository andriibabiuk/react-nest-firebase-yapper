import { imageTypesLabel, maxSizeLabel } from '@/features/uploads/image-upload-policy'
import { type UploadErrorMessages, uploadErrorMessage } from '@/features/uploads/upload-errors'
import { ApiError, apiErrorMessage } from '@/lib/api'
import { AVATAR_POLICY } from './avatar-policy'

const AVATAR_UPLOAD_MESSAGES: UploadErrorMessages = {
  unauthorized: 'You are not allowed to upload this photo. Sign in again and retry with a different image.',
  quotaExceeded: 'Photo storage is full right now. Try again later.',
  fallback: 'Could not upload your photo. Please try again.',
}

export function avatarUploadErrorMessage(error: unknown): string {
  const uploadMessage = uploadErrorMessage(error, AVATAR_UPLOAD_MESSAGES)
  if (uploadMessage !== null) return uploadMessage
  if (error instanceof ApiError && error.code === 'VALIDATION_FAILED') {
    return `Your photo was not accepted. Choose a ${imageTypesLabel(AVATAR_POLICY)} image under ${maxSizeLabel(AVATAR_POLICY)}.`
  }
  return apiErrorMessage(error, 'Could not update your photo. Please try again.')
}

export function avatarRemoveErrorMessage(error: unknown): string {
  return apiErrorMessage(error, 'Could not remove your photo. Please try again.')
}
