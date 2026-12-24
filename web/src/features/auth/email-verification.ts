import type { QueryClient } from '@tanstack/react-query'
import { reload, sendEmailVerification, type User } from 'firebase/auth'
import { meQueryKey } from '@/features/me/me-query'
import { paths } from '@/lib/paths'
import { hasPasswordProvider } from './auth-providers'

function sentAtKey(uid: string): string {
  return `yapper:verification-email-sent-at:${uid}`
}

export function readVerificationEmailSentAt(uid: string): number | null {
  try {
    const value = Number(window.sessionStorage.getItem(sentAtKey(uid)))
    return Number.isFinite(value) && value > 0 ? value : null
  } catch {
    return null
  }
}

export function recordVerificationEmailSentAt(uid: string, sentAt: number): void {
  try {
    window.sessionStorage.setItem(sentAtKey(uid), String(sentAt))
  } catch {
    return
  }
}

export function needsEmailVerification(user: User, emailVerified: boolean): boolean {
  return !emailVerified && user.email !== null && hasPasswordProvider(user)
}

export async function hasVerifiedEmailToken(user: User): Promise<boolean> {
  try {
    const { claims } = await user.getIdTokenResult()
    return claims.email_verified === true
  } catch {
    return user.emailVerified
  }
}

export async function sendVerificationEmail(user: User): Promise<number> {
  await sendEmailVerification(user, { url: new URL(paths.home, window.location.origin).toString() })
  const sentAt = Date.now()
  recordVerificationEmailSentAt(user.uid, sentAt)
  return sentAt
}

export async function refreshEmailVerification(
  user: User,
  queryClient: QueryClient,
  { onlyIfVerified = false }: { onlyIfVerified?: boolean } = {},
): Promise<boolean> {
  await reload(user)
  if (onlyIfVerified && !user.emailVerified) return false
  await user.getIdToken(true)
  await queryClient.invalidateQueries({ queryKey: meQueryKey(user.uid) })
  return user.emailVerified
}
