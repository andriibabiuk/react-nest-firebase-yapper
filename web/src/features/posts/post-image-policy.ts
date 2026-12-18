import {
  type ImageUploadPolicy,
  imageFileAccept,
  imageTypesLabel,
  maxSizeLabel,
} from '@/features/uploads/image-upload-policy'
import type { UploadErrorMessages } from '@/features/uploads/upload-errors'

export const POST_IMAGE_POLICY = {
  contentTypes: ['image/jpeg', 'image/png', 'image/webp'],
  maxBytes: 5 * 1024 * 1024,
  shape: { kind: 'fit', maxSide: 1600 },
  outputTypes: ['image/webp', 'image/jpeg'],
  outputQuality: 0.85,
} as const satisfies ImageUploadPolicy

export const POST_IMAGE_FILE_ACCEPT = imageFileAccept(POST_IMAGE_POLICY)

export const POST_IMAGE_UPLOAD_MESSAGES: UploadErrorMessages = {
  unauthorized: 'You are not allowed to upload this image. Sign in again and retry with a different image.',
  quotaExceeded: 'Image storage is full right now. Try again later.',
  fallback: 'Could not upload your image. Please try again.',
}

export const POST_IMAGE_REJECTED_MESSAGE = `Your image was not accepted. Choose a ${imageTypesLabel(POST_IMAGE_POLICY)} image under ${maxSizeLabel(POST_IMAGE_POLICY)}.`

export function postImageStoragePath(uid: string): string {
  return `posts/${uid}/${crypto.randomUUID()}`
}
