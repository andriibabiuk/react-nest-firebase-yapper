import { isOwnedUploadPath, type UploadedImagePolicy } from '../uploads/uploaded-image-policy.js'

const AVATAR_FILE_NAME = '[A-Za-z0-9_-]{1,128}'
const OWNER_ID_PATTERN = '[^/]+'

export const AVATAR_POLICY: UploadedImagePolicy = {
  pathPrefix: (uid) => `users/${uid}/avatars/`,
  contentTypes: ['image/jpeg', 'image/png', 'image/webp'],
  maxBytes: 2 * 1024 * 1024,
  fileNamePattern: new RegExp(`^${AVATAR_FILE_NAME}$`),
}

export const AVATAR_PATH_PATTERN = new RegExp(`^${AVATAR_POLICY.pathPrefix(OWNER_ID_PATTERN)}${AVATAR_FILE_NAME}$`)

export function isOwnAvatarPath(uid: string, path: string): boolean {
  return isOwnedUploadPath(AVATAR_POLICY, uid, path)
}
