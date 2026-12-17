import { FirebaseError } from 'firebase/app'
import { AuthErrorCodes } from 'firebase/auth'
import { ApiError, NETWORK_ERROR_MESSAGE } from '@/lib/api'

type ErrorMessages = Partial<Record<string, string>>

const TOO_MANY_ATTEMPTS_MESSAGE = 'Too many attempts. Wait a few minutes and try again.'
const INVALID_EMAIL_MESSAGE = 'Enter a valid email address.'

const COMMON_MESSAGES: ErrorMessages = {
  [AuthErrorCodes.NETWORK_REQUEST_FAILED]: NETWORK_ERROR_MESSAGE,
  [AuthErrorCodes.TOO_MANY_ATTEMPTS_TRY_LATER]: TOO_MANY_ATTEMPTS_MESSAGE,
}

export function firebaseErrorCode(error: unknown): string | undefined {
  return error instanceof FirebaseError ? error.code : undefined
}

export function isNetworkError(error: unknown): boolean {
  return (
    firebaseErrorCode(error) === AuthErrorCodes.NETWORK_REQUEST_FAILED ||
    (error instanceof ApiError && error.code === 'NETWORK_ERROR')
  )
}

export function isTooManyRequestsError(error: unknown): boolean {
  return firebaseErrorCode(error) === AuthErrorCodes.TOO_MANY_ATTEMPTS_TRY_LATER
}

function authErrorMessage(error: unknown, messages: ErrorMessages, fallback: string): string {
  if (isNetworkError(error)) {
    return NETWORK_ERROR_MESSAGE
  }
  const code = firebaseErrorCode(error)
  if (code === undefined) {
    return fallback
  }
  return messages[code] ?? COMMON_MESSAGES[code] ?? fallback
}

const WRONG_CREDENTIALS_MESSAGE = 'Incorrect email or password.'

const SIGN_IN_MESSAGES: ErrorMessages = {
  [AuthErrorCodes.INVALID_LOGIN_CREDENTIALS]: WRONG_CREDENTIALS_MESSAGE,
  [AuthErrorCodes.INVALID_PASSWORD]: WRONG_CREDENTIALS_MESSAGE,
  [AuthErrorCodes.USER_DELETED]: WRONG_CREDENTIALS_MESSAGE,
  [AuthErrorCodes.INVALID_EMAIL]: INVALID_EMAIL_MESSAGE,
  [AuthErrorCodes.USER_DISABLED]: 'This account has been disabled.',
}

export function signInErrorMessage(error: unknown): string {
  return authErrorMessage(error, SIGN_IN_MESSAGES, 'Could not sign in. Please try again.')
}

const SIGN_UP_MESSAGES: ErrorMessages = {
  [AuthErrorCodes.EMAIL_EXISTS]: 'An account with this email already exists. Sign in instead.',
  [AuthErrorCodes.WEAK_PASSWORD]: 'This password is too weak. Choose a longer, less common password.',
  [AuthErrorCodes.INVALID_EMAIL]: INVALID_EMAIL_MESSAGE,
}

export function signUpErrorMessage(error: unknown): string {
  return authErrorMessage(error, SIGN_UP_MESSAGES, 'Could not create your account. Please try again.')
}

const VERIFICATION_EMAIL_MESSAGES: ErrorMessages = {
  [AuthErrorCodes.TOO_MANY_ATTEMPTS_TRY_LATER]:
    'Too many verification emails were requested. Wait a few minutes before trying again.',
}

export function verificationEmailErrorMessage(error: unknown): string {
  return authErrorMessage(
    error,
    VERIFICATION_EMAIL_MESSAGES,
    'The verification email could not be sent. Please try again.',
  )
}

export function verificationCheckErrorMessage(error: unknown): string {
  return authErrorMessage(error, {}, 'Could not check your verification status. Please try again.')
}
