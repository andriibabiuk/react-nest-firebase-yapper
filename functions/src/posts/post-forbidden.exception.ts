import { HttpStatus } from '@nestjs/common'
import { ApiException } from '../common/api.exception.js'

export class PostForbiddenException extends ApiException {
  constructor() {
    super(HttpStatus.FORBIDDEN, 'FORBIDDEN', 'Only the author can change this post')
  }
}
