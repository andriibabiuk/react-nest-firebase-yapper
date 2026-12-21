import { HttpStatus } from '@nestjs/common'
import { ApiException } from '../common/api.exception.js'

export class CommentForbiddenException extends ApiException {
  constructor() {
    super(HttpStatus.FORBIDDEN, 'FORBIDDEN', 'Only the author can change this comment')
  }
}
