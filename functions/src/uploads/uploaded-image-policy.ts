export interface UploadedImagePolicy {
  pathPrefix(ownerId: string): string
  contentTypes: readonly string[]
  maxBytes: number
  fileNamePattern: RegExp
}

export function isOwnedUploadPath(policy: UploadedImagePolicy, ownerId: string, path: string): boolean {
  const prefix = policy.pathPrefix(ownerId)
  return path.startsWith(prefix) && policy.fileNamePattern.test(path.slice(prefix.length))
}

export function isAllowedContentType(policy: UploadedImagePolicy, contentType: string | undefined): boolean {
  return contentType !== undefined && policy.contentTypes.includes(contentType)
}

export function isAllowedSize(policy: UploadedImagePolicy, size: number): boolean {
  return Number.isFinite(size) && size > 0 && size < policy.maxBytes
}
