import { sendPasswordResetEmail } from 'firebase/auth'
import { auth } from '@/lib/firebase'
import { paths } from '@/lib/paths'
import { isAccountNotFoundError } from './auth-errors'
import { withRedirect } from './redirect'

export type PasswordResetRequest = {
  email: string
  redirect: string | null
}

export async function sendPasswordReset({ email, redirect }: PasswordResetRequest): Promise<number> {
  const url = new URL(withRedirect(paths.signIn, redirect), window.location.origin).toString()
  try {
    await sendPasswordResetEmail(auth, email, { url })
  } catch (error) {
    if (!isAccountNotFoundError(error)) throw error
  }
  return Date.now()
}

export function emailFromState(state: unknown): string {
  if (typeof state !== 'object' || state === null || !('email' in state)) return ''
  return typeof state.email === 'string' ? state.email : ''
}
