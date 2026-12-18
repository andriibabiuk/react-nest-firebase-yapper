import { HttpStatus } from '@nestjs/common'
import { ApiException } from '../common/api.exception.js'

export class EmailNotVerifiedException extends ApiException {
  constructor() {
    super(HttpStatus.FORBIDDEN, 'EMAIL_NOT_VERIFIED', 'Verify your email address to do this')
  }
}
