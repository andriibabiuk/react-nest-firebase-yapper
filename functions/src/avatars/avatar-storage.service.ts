import { Injectable } from '@nestjs/common'
import { type UploadedImageProblem, UploadedImageService } from '../uploads/uploaded-image.service.js'
import { AVATAR_POLICY } from './avatar-policy.js'

const BYTES_PER_MEGABYTE = 1024 * 1024

const PROBLEM_MESSAGES: Record<UploadedImageProblem, string> = {
  'not-owned': 'photoPath must point to one of your own avatar uploads',
  missing: 'photoPath must point to an uploaded file',
  'not-allowed': `photoPath must point to a JPEG, PNG or WebP image under ${String(AVATAR_POLICY.maxBytes / BYTES_PER_MEGABYTE)} MB`,
}

@Injectable()
export class AvatarStorage {
  constructor(private readonly uploadedImages: UploadedImageService) {}

  async findProblem(uid: string, path: string): Promise<string | null> {
    const problem = await this.uploadedImages.findProblem(AVATAR_POLICY, uid, path)
    return problem === null ? null : PROBLEM_MESSAGES[problem]
  }

  deleteAll(uid: string): Promise<number> {
    return this.uploadedImages.deleteAll(AVATAR_POLICY, uid)
  }

  deleteQuietly(path: string): Promise<void> {
    return this.uploadedImages.deleteQuietly(path)
  }
}
