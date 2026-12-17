import { type QueryClient } from '@tanstack/react-query'
import { EmailAuthProvider, reload, sendEmailVerification, type User } from 'firebase/auth'
import { meQueryKey } from '@/features/me/me-query'
import { paths } from '@/lib/paths'

export const RESEND_COOLDOWN_MS = 60_000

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
  return (
    !emailVerified &&
    user.email !== null &&
    user.providerData.some((provider) => provider.providerId === EmailAuthProvider.PROVIDER_ID)
  )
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
  if (onlyIfVerified && !user.emailVerified) {
    return false
  }
  await user.getIdToken(true)
  await queryClient.invalidateQueries({ queryKey: meQueryKey(user.uid) })
  return user.emailVerified
}
