import { HttpStatus } from '@nestjs/common'
import { ApiException } from '../common/api.exception.js'

export class UserNotFoundException extends ApiException {
  constructor() {
    super(HttpStatus.NOT_FOUND, 'USER_NOT_FOUND', 'User not found')
  }
}
