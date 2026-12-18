import { type UploadedImagePolicy, isOwnedUploadPath } from '../uploads/uploaded-image-policy.js'
import { type UploadedImageProblem } from '../uploads/uploaded-image.service.js'

const POST_IMAGE_FILE_NAME = '[A-Za-z0-9_-]{1,128}'
const OWNER_ID_PATTERN = '[^/]+'
const BYTES_PER_MEGABYTE = 1024 * 1024

export const POST_IMAGE_POLICY: UploadedImagePolicy = {
  pathPrefix: (uid) => `posts/${uid}/`,
  contentTypes: ['image/jpeg', 'image/png', 'image/webp'],
  maxBytes: 5 * 1024 * 1024,
  fileNamePattern: new RegExp(`^${POST_IMAGE_FILE_NAME}$`),
}

export const POST_IMAGE_PATH_PATTERN = new RegExp(
  `^${POST_IMAGE_POLICY.pathPrefix(OWNER_ID_PATTERN)}${POST_IMAGE_FILE_NAME}$`,
)

export const POST_IMAGE_PROBLEM_MESSAGES: Record<UploadedImageProblem, string> = {
  'not-owned': 'imagePath must point to one of your own post image uploads',
  missing: 'imagePath must point to an uploaded file',
  'not-allowed': `imagePath must point to a JPEG, PNG or WebP image under ${String(POST_IMAGE_POLICY.maxBytes / BYTES_PER_MEGABYTE)} MB`,
}

export function isOwnPostImagePath(uid: string, path: string): boolean {
  return isOwnedUploadPath(POST_IMAGE_POLICY, uid, path)
}
