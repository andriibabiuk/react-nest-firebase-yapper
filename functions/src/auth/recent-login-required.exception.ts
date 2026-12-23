import { HttpStatus } from '@nestjs/common'
import { ApiException } from '../common/api.exception.js'

export class RecentLoginRequiredException extends ApiException {
  constructor() {
    super(HttpStatus.FORBIDDEN, 'RECENT_LOGIN_REQUIRED', 'Sign in again to do this')
  }
}
