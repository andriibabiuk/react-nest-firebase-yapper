import { HttpStatus } from '@nestjs/common'
import { ApiException } from '../common/api.exception.js'

export class PostNotFoundException extends ApiException {
  constructor() {
    super(HttpStatus.NOT_FOUND, 'POST_NOT_FOUND', 'Post not found')
  }
}
