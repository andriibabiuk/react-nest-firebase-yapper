export type ImageShape = { kind: 'square'; size: number } | { kind: 'fit'; maxSide: number }

export type ImageUploadPolicy = {
  contentTypes: readonly string[]
  maxBytes: number
  shape: ImageShape
  outputTypes: readonly string[]
  outputQuality: number
}

const BYTES_PER_MEGABYTE = 1024 * 1024

const TYPE_LABELS: Partial<Record<string, string>> = {
  'image/jpeg': 'JPEG',
  'image/png': 'PNG',
  'image/webp': 'WebP',
}

export function isAllowedImageType(policy: ImageUploadPolicy, type: string): boolean {
  return policy.contentTypes.includes(type)
}

export function isAllowedImageSize(policy: ImageUploadPolicy, size: number): boolean {
  return size > 0 && size < policy.maxBytes
}

export function imageFileAccept(policy: ImageUploadPolicy): string {
  return policy.contentTypes.join(',')
}

export function imageTypesLabel(policy: ImageUploadPolicy): string {
  const labels = policy.contentTypes.map((type) => TYPE_LABELS[type] ?? type)
  if (labels.length < 2) return labels.join('')
  return `${labels.slice(0, -1).join(', ')} or ${labels.at(-1) ?? ''}`
}

export function maxSizeLabel(policy: ImageUploadPolicy): string {
  return `${String(policy.maxBytes / BYTES_PER_MEGABYTE)} MB`
}
