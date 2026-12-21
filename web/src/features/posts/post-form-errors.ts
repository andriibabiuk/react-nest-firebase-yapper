import type { UseFormSetError } from 'react-hook-form'
import { ImagePreparationError } from '@/features/uploads/prepare-image'
import { isUploadCanceled } from '@/features/uploads/upload-errors'
import { ApiError, apiErrorMessage } from '@/lib/api'
import { postImageErrorMessage } from './post-image-upload'
import { type PostInput, setPostFieldErrors } from './post-schema'

type PostFormErrorMessages = {
  emailNotVerified: string
  fallback: string
}

export function isEmailNotVerifiedError(error: unknown): boolean {
  return error instanceof ApiError && error.code === 'EMAIL_NOT_VERIFIED'
}

export function setPostFormErrors(
  setError: UseFormSetError<PostInput>,
  error: unknown,
  messages: PostFormErrorMessages,
): void {
  if (isUploadCanceled(error) || error instanceof ImagePreparationError) return
  const imageMessage = postImageErrorMessage(error)
  if (imageMessage) setError('root', { message: imageMessage })
  if (setPostFieldErrors(setError, error) || imageMessage) return
  const message = isEmailNotVerifiedError(error) ? messages.emailNotVerified : apiErrorMessage(error, messages.fallback)
  setError('root', { message })
}
