import {
  type ImageShape,
  type ImageUploadPolicy,
  imageTypesLabel,
  isAllowedImageSize,
  isAllowedImageType,
} from './image-upload-policy'

export class ImagePreparationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ImagePreparationError'
  }
}

const UNREADABLE_MESSAGE = 'This image could not be read. Choose a different file.'
const ENCODING_FAILED_MESSAGE = 'This image could not be prepared for upload. Choose a different file.'

type DrawArea = {
  sourceX: number
  sourceY: number
  sourceWidth: number
  sourceHeight: number
  width: number
  height: number
}

async function decodeImage(file: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new ImagePreparationError(UNREADABLE_MESSAGE)
  }
}

function drawArea(image: ImageBitmap, shape: ImageShape): DrawArea {
  if (shape.kind === 'square') {
    const side = Math.min(image.width, image.height)
    const size = Math.min(side, shape.size)
    return {
      sourceX: (image.width - side) / 2,
      sourceY: (image.height - side) / 2,
      sourceWidth: side,
      sourceHeight: side,
      width: size,
      height: size,
    }
  }
  const scale = Math.min(1, shape.maxSide / Math.max(image.width, image.height))
  return {
    sourceX: 0,
    sourceY: 0,
    sourceWidth: image.width,
    sourceHeight: image.height,
    width: Math.max(1, Math.round(image.width * scale)),
    height: Math.max(1, Math.round(image.height * scale)),
  }
}

function drawImage(image: ImageBitmap, shape: ImageShape): HTMLCanvasElement {
  if (image.width === 0 || image.height === 0) throw new ImagePreparationError(UNREADABLE_MESSAGE)
  const area = drawArea(image, shape)
  const canvas = document.createElement('canvas')
  canvas.width = area.width
  canvas.height = area.height
  const context = canvas.getContext('2d')
  if (!context) throw new ImagePreparationError(ENCODING_FAILED_MESSAGE)
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, area.width, area.height)
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'high'
  context.drawImage(
    image,
    area.sourceX,
    area.sourceY,
    area.sourceWidth,
    area.sourceHeight,
    0,
    0,
    area.width,
    area.height,
  )
  return canvas
}

function encodeCanvas(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob(resolve, type, quality)
  })
}

export async function prepareImage(file: File, policy: ImageUploadPolicy): Promise<Blob> {
  if (!isAllowedImageType(policy, file.type)) {
    throw new ImagePreparationError(`Choose a ${imageTypesLabel(policy)} image.`)
  }
  const image = await decodeImage(file)
  try {
    const canvas = drawImage(image, policy.shape)
    for (const type of policy.outputTypes) {
      const blob = await encodeCanvas(canvas, type, policy.outputQuality)
      if (blob?.type === type && isAllowedImageSize(policy, blob.size)) return blob
    }
    throw new ImagePreparationError(ENCODING_FAILED_MESSAGE)
  } finally {
    image.close()
  }
}
