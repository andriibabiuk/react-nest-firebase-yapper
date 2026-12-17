import { Injectable, Logger } from '@nestjs/common'
import { Storage } from 'firebase-admin/storage'
import { AVATAR_MAX_BYTES, isAllowedAvatarContentType, isAllowedAvatarSize, isOwnAvatarPath } from './avatar-policy.js'

const NOT_FOUND_STATUS = 404
const BYTES_PER_MEGABYTE = 1024 * 1024

interface AvatarMetadata {
  contentType?: string
  size?: string | number
}

function isNotFound(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: unknown }).code === NOT_FOUND_STATUS
}

@Injectable()
export class AvatarStorage {
  private readonly logger = new Logger(AvatarStorage.name)

  constructor(private readonly storage: Storage) {}

  async findProblem(uid: string, path: string): Promise<string | null> {
    if (!isOwnAvatarPath(uid, path)) {
      return 'photoPath must point to one of your own avatar uploads'
    }
    const metadata = await this.readMetadata(path)
    if (!metadata) {
      return 'photoPath must point to an uploaded file'
    }
    if (!isAllowedAvatarContentType(metadata.contentType) || !isAllowedAvatarSize(Number(metadata.size))) {
      return `photoPath must point to a JPEG, PNG or WebP image under ${String(AVATAR_MAX_BYTES / BYTES_PER_MEGABYTE)} MB`
    }
    return null
  }

  async deleteQuietly(path: string): Promise<void> {
    try {
      await this.storage.bucket().file(path).delete({ ignoreNotFound: true })
    } catch (error) {
      this.logger.warn(`Could not delete avatar ${path}: ${error instanceof Error ? error.message : String(error)}`)
    }
  }

  private async readMetadata(path: string): Promise<AvatarMetadata | null> {
    try {
      const [metadata] = await this.storage.bucket().file(path).getMetadata()
      return metadata
    } catch (error) {
      if (isNotFound(error)) {
        return null
      }
      throw error
    }
  }
}
