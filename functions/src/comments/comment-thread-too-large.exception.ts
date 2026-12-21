import { HttpStatus } from '@nestjs/common'
import { ApiException } from '../common/api.exception.js'

export class CommentThreadTooLargeException extends ApiException {
  constructor(maxReplies: number) {
    super(
      HttpStatus.CONFLICT,
      'CONFLICT',
      `This comment has more than ${String(maxReplies)} replies and cannot be deleted together with them`,
    )
  }
}
