import { HttpStatus } from '@nestjs/common'
import { ApiException } from '../common/api.exception.js'

export class CommentNotFoundException extends ApiException {
  constructor() {
    super(HttpStatus.NOT_FOUND, 'COMMENT_NOT_FOUND', 'Comment not found')
  }
}
