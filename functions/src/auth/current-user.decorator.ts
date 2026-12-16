import { createParamDecorator, type ExecutionContext } from '@nestjs/common'
import { type AuthenticatedRequest, type AuthUser } from './auth-user.js'
import { UnauthenticatedException } from './unauthenticated.exception.js'

export const CurrentUser = createParamDecorator((_data: unknown, context: ExecutionContext): AuthUser => {
  const { user } = context.switchToHttp().getRequest<AuthenticatedRequest>()
  if (!user) {
    throw new UnauthenticatedException()
  }
  return user
})
