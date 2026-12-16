import { HttpStatus } from '@nestjs/common'
import { ApiException } from '../common/api.exception.js'

export class UnauthenticatedException extends ApiException {
  constructor(message = 'Authentication required') {
    super(HttpStatus.UNAUTHORIZED, 'UNAUTHENTICATED', message)
  }
}
