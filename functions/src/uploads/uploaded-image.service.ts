import { Injectable, Logger } from '@nestjs/common'
import { Storage } from 'firebase-admin/storage'
import {
  isAllowedContentType,
  isAllowedSize,
  isOwnedUploadPath,
  type UploadedImagePolicy,
} from './uploaded-image-policy.js'

const NOT_FOUND_STATUS = 404
const DELETE_PAGE_SIZE = 25

export type UploadedImageProblem = 'not-owned' | 'missing' | 'not-allowed'

interface UploadedFileMetadata {
  contentType?: string
  size?: string | number
}

function isNotFound(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: unknown }).code === NOT_FOUND_STATUS
}

@Injectable()
export class UploadedImageService {
  private readonly logger = new Logger(UploadedImageService.name)

  constructor(private readonly storage: Storage) {}

  async findProblem(policy: UploadedImagePolicy, ownerId: string, path: string): Promise<UploadedImageProblem | null> {
    if (!isOwnedUploadPath(policy, ownerId, path)) {
      return 'not-owned'
    }
    const metadata = await this.readMetadata(path)
    if (!metadata) {
      return 'missing'
    }
    if (!isAllowedContentType(policy, metadata.contentType) || !isAllowedSize(policy, Number(metadata.size))) {
      return 'not-allowed'
    }
    return null
  }

  async deleteQuietly(path: string): Promise<void> {
    try {
      await this.storage.bucket().file(path).delete({ ignoreNotFound: true })
    } catch (error) {
      this.logger.warn(`Could not delete ${path}: ${error instanceof Error ? error.message : String(error)}`)
    }
  }

  async deleteAll(policy: UploadedImagePolicy, ownerId: string): Promise<number> {
    let deleted = 0
    let files = await this.listPage(policy.pathPrefix(ownerId))
    while (files.length > 0) {
      await Promise.all(files.map((file) => file.delete({ ignoreNotFound: true })))
      deleted += files.length
      files = await this.listPage(policy.pathPrefix(ownerId))
    }
    return deleted
  }

  private async listPage(prefix: string) {
    const [files] = await this.storage.bucket().getFiles({ prefix, maxResults: DELETE_PAGE_SIZE, autoPaginate: false })
    return files
  }

  private async readMetadata(path: string): Promise<UploadedFileMetadata | null> {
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
