import {
  AVATAR_OUTPUT_QUALITY,
  AVATAR_OUTPUT_SIZE,
  AVATAR_OUTPUT_TYPES,
  isAllowedAvatarSize,
  isAllowedAvatarType,
} from './avatar-policy'

export class AvatarImageError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AvatarImageError'
  }
}

const UNSUPPORTED_TYPE_MESSAGE = 'Choose a JPEG, PNG or WebP image.'
const UNREADABLE_MESSAGE = 'This image could not be read. Choose a different file.'
const ENCODING_FAILED_MESSAGE = 'This image could not be prepared for upload. Choose a different file.'

async function decodeImage(file: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new AvatarImageError(UNREADABLE_MESSAGE)
  }
}

function drawSquare(image: ImageBitmap): HTMLCanvasElement {
  const side = Math.min(image.width, image.height)
  if (side === 0) throw new AvatarImageError(UNREADABLE_MESSAGE)
  const size = Math.min(side, AVATAR_OUTPUT_SIZE)
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (!context) throw new AvatarImageError(ENCODING_FAILED_MESSAGE)
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, size, size)
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'high'
  context.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, size, size)
  return canvas
}

function encodeCanvas(canvas: HTMLCanvasElement, type: string): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob(resolve, type, AVATAR_OUTPUT_QUALITY)
  })
}

export async function prepareAvatarImage(file: File): Promise<Blob> {
  if (!isAllowedAvatarType(file.type)) throw new AvatarImageError(UNSUPPORTED_TYPE_MESSAGE)
  const image = await decodeImage(file)
  try {
    const canvas = drawSquare(image)
    for (const type of AVATAR_OUTPUT_TYPES) {
      const blob = await encodeCanvas(canvas, type)
      if (blob?.type === type && isAllowedAvatarSize(blob.size)) return blob
    }
    throw new AvatarImageError(ENCODING_FAILED_MESSAGE)
  } finally {
    image.close()
  }
}
