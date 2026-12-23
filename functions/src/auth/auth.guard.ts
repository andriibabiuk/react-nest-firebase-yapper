import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { Auth, AuthErrorCode, FirebaseAuthError } from 'firebase-admin/auth'
import { type AuthenticatedRequest } from './auth-user.js'
import { IS_PUBLIC_KEY } from './public.decorator.js'
import { UnauthenticatedException } from './unauthenticated.exception.js'

const BEARER_PATTERN = /^Bearer\s+(\S+)\s*$/i

const TOKEN_ERROR_MESSAGES: Partial<Record<string, string>> = {
  [AuthErrorCode.ID_TOKEN_EXPIRED]: 'ID token has expired',
  [AuthErrorCode.ID_TOKEN_REVOKED]: 'ID token has been revoked',
  [AuthErrorCode.USER_DISABLED]: 'User account is disabled',
  [AuthErrorCode.USER_NOT_FOUND]: 'User account no longer exists',
  [AuthErrorCode.INVALID_ID_TOKEN]: 'Invalid ID token',
  [AuthErrorCode.INVALID_ARGUMENT]: 'Invalid ID token',
}

function tokenErrorMessage(error: unknown): string | undefined {
  if (!(error instanceof FirebaseAuthError)) {
    return undefined
  }
  const code = Object.keys(TOKEN_ERROR_MESSAGES).find((key) => error.hasCode(key))
  return code === undefined ? undefined : TOKEN_ERROR_MESSAGES[code]
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly auth: Auth,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ])
    if (isPublic) {
      return true
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>()
    const token = BEARER_PATTERN.exec(request.headers.authorization ?? '')?.[1]
    if (!token) {
      throw new UnauthenticatedException()
    }

    try {
      const decoded = await this.auth.verifyIdToken(token, true)
      request.user = {
        uid: decoded.uid,
        email: decoded.email ?? null,
        emailVerified: decoded.email_verified ?? false,
        name: typeof decoded.name === 'string' ? decoded.name : null,
        picture: typeof decoded.picture === 'string' ? decoded.picture : null,
        authTime: decoded.auth_time,
      }
      return true
    } catch (error) {
      const message = tokenErrorMessage(error)
      if (message === undefined) {
        throw error
      }
      throw new UnauthenticatedException(message)
    }
  }
}
