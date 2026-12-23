import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common'
import { type AuthenticatedRequest } from './auth-user.js'
import { RecentLoginRequiredException } from './recent-login-required.exception.js'
import { UnauthenticatedException } from './unauthenticated.exception.js'

const RECENT_LOGIN_MAX_AGE_SECONDS = 5 * 60

@Injectable()
export class RecentLoginGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const { user } = context.switchToHttp().getRequest<AuthenticatedRequest>()
    if (!user) {
      throw new UnauthenticatedException()
    }
    if (Date.now() / 1000 - user.authTime > RECENT_LOGIN_MAX_AGE_SECONDS) {
      throw new RecentLoginRequiredException()
    }
    return true
  }
}
