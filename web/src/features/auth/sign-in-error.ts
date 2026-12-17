import { FirebaseError } from 'firebase/app'
import { AuthErrorCodes } from 'firebase/auth'
import { NETWORK_ERROR_MESSAGE } from '@/lib/api'

const WRONG_CREDENTIALS_MESSAGE = 'Incorrect email or password.'
const FALLBACK_MESSAGE = 'Could not sign in. Please try again.'

const SIGN_IN_ERROR_MESSAGES: Partial<Record<string, string>> = {
  [AuthErrorCodes.INVALID_LOGIN_CREDENTIALS]: WRONG_CREDENTIALS_MESSAGE,
  [AuthErrorCodes.INVALID_PASSWORD]: WRONG_CREDENTIALS_MESSAGE,
  [AuthErrorCodes.USER_DELETED]: WRONG_CREDENTIALS_MESSAGE,
  [AuthErrorCodes.INVALID_EMAIL]: 'Enter a valid email address.',
  [AuthErrorCodes.USER_DISABLED]: 'This account has been disabled.',
  [AuthErrorCodes.TOO_MANY_ATTEMPTS_TRY_LATER]: 'Too many attempts. Wait a few minutes and try again.',
  [AuthErrorCodes.NETWORK_REQUEST_FAILED]: NETWORK_ERROR_MESSAGE,
}

export function signInErrorMessage(error: unknown): string {
  if (error instanceof FirebaseError) {
    return SIGN_IN_ERROR_MESSAGES[error.code] ?? FALLBACK_MESSAGE
  }
  return FALLBACK_MESSAGE
}
