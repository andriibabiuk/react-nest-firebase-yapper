export const AVATAR_CONTENT_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const

export type AvatarContentType = (typeof AVATAR_CONTENT_TYPES)[number]

export const AVATAR_MAX_BYTES = 2 * 1024 * 1024

export const AVATAR_OUTPUT_SIZE = 512

export const AVATAR_OUTPUT_TYPES = ['image/webp', 'image/jpeg'] as const satisfies readonly AvatarContentType[]

export const AVATAR_OUTPUT_QUALITY = 0.85

export const AVATAR_FILE_ACCEPT = AVATAR_CONTENT_TYPES.join(',')

export function isAllowedAvatarType(type: string): type is AvatarContentType {
  return (AVATAR_CONTENT_TYPES as readonly string[]).includes(type)
}

export function isAllowedAvatarSize(size: number): boolean {
  return size > 0 && size < AVATAR_MAX_BYTES
}

export function avatarStoragePath(uid: string): string {
  return `users/${uid}/avatars/${crypto.randomUUID()}`
}
