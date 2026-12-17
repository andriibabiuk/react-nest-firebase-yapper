export const AVATAR_CONTENT_TYPES: readonly string[] = ['image/jpeg', 'image/png', 'image/webp']

export const AVATAR_MAX_BYTES = 2 * 1024 * 1024

export const AVATAR_ID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/

export const AVATAR_PATH_PATTERN = /^users\/[^/]+\/avatars\/[A-Za-z0-9_-]{1,128}$/

export function isOwnAvatarPath(uid: string, path: string): boolean {
  const prefix = `users/${uid}/avatars/`
  return path.startsWith(prefix) && AVATAR_ID_PATTERN.test(path.slice(prefix.length))
}

export function isAllowedAvatarContentType(contentType: string | undefined): boolean {
  return contentType !== undefined && AVATAR_CONTENT_TYPES.includes(contentType)
}

export function isAllowedAvatarSize(size: number): boolean {
  return Number.isFinite(size) && size > 0 && size < AVATAR_MAX_BYTES
}
