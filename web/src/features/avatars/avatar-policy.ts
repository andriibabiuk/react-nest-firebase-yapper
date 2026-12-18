import { type ImageUploadPolicy, imageFileAccept } from '@/features/uploads/image-upload-policy'

export const AVATAR_POLICY = {
  contentTypes: ['image/jpeg', 'image/png', 'image/webp'],
  maxBytes: 2 * 1024 * 1024,
  shape: { kind: 'square', size: 512 },
  outputTypes: ['image/webp', 'image/jpeg'],
  outputQuality: 0.85,
} as const satisfies ImageUploadPolicy

export const AVATAR_FILE_ACCEPT = imageFileAccept(AVATAR_POLICY)

export function avatarStoragePath(uid: string): string {
  return `users/${uid}/avatars/${crypto.randomUUID()}`
}
