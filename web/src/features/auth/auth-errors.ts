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

export function isAccountNotFoundError(error: unknown): boolean {
  return firebaseErrorCode(error) === AuthErrorCodes.USER_DELETED
}

export function isTooManyRequestsError(error: unknown): boolean {
  return firebaseErrorCode(error) === AuthErrorCodes.TOO_MANY_ATTEMPTS_TRY_LATER
}

function authErrorMessage(error: unknown, messages: ErrorMessages, fallback: string): string {
  if (isNetworkError(error)) return NETWORK_ERROR_MESSAGE
  const code = firebaseErrorCode(error)
  if (code === undefined) return fallback
  return messages[code] ?? COMMON_MESSAGES[code] ?? fallback
}

const WRONG_CREDENTIALS_MESSAGE = 'Incorrect email or password.'
const ACCOUNT_DISABLED_MESSAGE = 'This account has been disabled.'

const SIGN_IN_MESSAGES: ErrorMessages = {
  [AuthErrorCodes.INVALID_LOGIN_CREDENTIALS]: WRONG_CREDENTIALS_MESSAGE,
  [AuthErrorCodes.INVALID_PASSWORD]: WRONG_CREDENTIALS_MESSAGE,
  [AuthErrorCodes.USER_DELETED]: WRONG_CREDENTIALS_MESSAGE,
  [AuthErrorCodes.INVALID_EMAIL]: INVALID_EMAIL_MESSAGE,
  [AuthErrorCodes.USER_DISABLED]: ACCOUNT_DISABLED_MESSAGE,
}

export function signInErrorMessage(error: unknown): string {
  return authErrorMessage(error, SIGN_IN_MESSAGES, 'Could not sign in. Please try again.')
}

export function isPopupBlockedError(error: unknown): boolean {
  return firebaseErrorCode(error) === AuthErrorCodes.POPUP_BLOCKED
}

const SILENT_GOOGLE_ERROR_CODES = new Set<string>([
  AuthErrorCodes.POPUP_CLOSED_BY_USER,
  AuthErrorCodes.EXPIRED_POPUP_REQUEST,
  AuthErrorCodes.USER_CANCELLED,
  AuthErrorCodes.REDIRECT_CANCELLED_BY_USER,
])

const GOOGLE_SIGN_IN_MESSAGES: ErrorMessages = {
  [AuthErrorCodes.NEED_CONFIRMATION]:
    'An account with this email already exists. Sign in with your email and password instead.',
  [AuthErrorCodes.USER_DISABLED]: ACCOUNT_DISABLED_MESSAGE,
}

export function googleSignInErrorMessage(error: unknown): string | null {
  const code = firebaseErrorCode(error)
  if (code !== undefined && SILENT_GOOGLE_ERROR_CODES.has(code)) return null
  return authErrorMessage(error, GOOGLE_SIGN_IN_MESSAGES, 'Could not sign in with Google. Please try again.')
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

const PASSWORD_RESET_MESSAGES: ErrorMessages = {
  [AuthErrorCodes.INVALID_EMAIL]: INVALID_EMAIL_MESSAGE,
  [AuthErrorCodes.TOO_MANY_ATTEMPTS_TRY_LATER]:
    'Too many reset emails were requested. Wait a few minutes before trying again.',
}

export function passwordResetErrorMessage(error: unknown): string {
  return authErrorMessage(error, PASSWORD_RESET_MESSAGES, 'The reset email could not be sent. Please try again.')
}

export type PasswordChangeErrorField = 'currentPassword' | 'newPassword' | 'root'

export type PasswordChangeError = {
  field: PasswordChangeErrorField
  message: string
}

const PASSWORD_CHANGE_FIELD_ERRORS: Partial<Record<string, PasswordChangeError>> = {
  [AuthErrorCodes.INVALID_LOGIN_CREDENTIALS]: {
    field: 'currentPassword',
    message: 'Your current password is incorrect.',
  },
  [AuthErrorCodes.INVALID_PASSWORD]: { field: 'currentPassword', message: 'Your current password is incorrect.' },
  [AuthErrorCodes.WEAK_PASSWORD]: {
    field: 'newPassword',
    message: 'This password is too weak. Choose a longer, less common password.',
  },
}

export function passwordChangeError(error: unknown): PasswordChangeError {
  const code = firebaseErrorCode(error)
  const fieldError = code === undefined ? undefined : PASSWORD_CHANGE_FIELD_ERRORS[code]
  if (fieldError && !isNetworkError(error)) return fieldError
  return { field: 'root', message: authErrorMessage(error, {}, 'Could not change your password. Please try again.') }
}

export type ReauthenticationError = {
  field: 'password' | 'root'
  message: string
}

const WRONG_PASSWORD_CODES = new Set<string>([
  AuthErrorCodes.INVALID_LOGIN_CREDENTIALS,
  AuthErrorCodes.INVALID_PASSWORD,
])

const REAUTHENTICATION_MESSAGES: ErrorMessages = {
  [AuthErrorCodes.POPUP_BLOCKED]: 'Your browser blocked the Google window. Allow pop-ups and try again.',
  [AuthErrorCodes.USER_MISMATCH]: 'Choose the Google account you use to sign in to Yapper.',
  [AuthErrorCodes.USER_DISABLED]: ACCOUNT_DISABLED_MESSAGE,
}

export function reauthenticationError(error: unknown, method: 'password' | 'google'): ReauthenticationError | null {
  const code = firebaseErrorCode(error)
  if (code !== undefined && method === 'google' && SILENT_GOOGLE_ERROR_CODES.has(code)) return null
  if (code !== undefined && method === 'password' && WRONG_PASSWORD_CODES.has(code)) {
    return { field: 'password', message: 'Incorrect password.' }
  }
  return {
    field: 'root',
    message: authErrorMessage(error, REAUTHENTICATION_MESSAGES, 'Could not confirm your identity. Please try again.'),
  }
}

export function verificationCheckErrorMessage(error: unknown): string {
  return authErrorMessage(error, {}, 'Could not check your verification status. Please try again.')
}
