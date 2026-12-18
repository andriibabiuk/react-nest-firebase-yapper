import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common'
import { type AuthenticatedRequest } from './auth-user.js'
import { EmailNotVerifiedException } from './email-not-verified.exception.js'
import { UnauthenticatedException } from './unauthenticated.exception.js'

@Injectable()
export class VerifiedEmailGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const { user } = context.switchToHttp().getRequest<AuthenticatedRequest>()
    if (!user) {
      throw new UnauthenticatedException()
    }
    if (!user.emailVerified) {
      throw new EmailNotVerifiedException()
    }
    return true
  }
}
