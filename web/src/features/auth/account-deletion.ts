import type { QueryClient } from '@tanstack/react-query'
import type { User } from 'firebase/auth'
import { deleteMe } from '@/features/me/me-query'
import { ApiError } from '@/lib/api'
import { reauthenticateWithGoogle, reauthenticateWithPassword } from './reauthentication'

export const deleteAccountMutationKey = ['delete-account'] as const

export type IdentityProof = { method: 'password'; password: string } | { method: 'google' }

export type AccountDeletionOutcome = 'deleted' | 'incomplete'

export function isDeletingAccount(queryClient: QueryClient): boolean {
  return queryClient.isMutating({ mutationKey: deleteAccountMutationKey }) > 0
}

export function isRecentLoginRequiredError(error: unknown): boolean {
  return error instanceof ApiError && error.code === 'RECENT_LOGIN_REQUIRED'
}

export async function confirmIdentity(user: User, proof: IdentityProof): Promise<void> {
  if (proof.method === 'password') {
    await reauthenticateWithPassword(user, proof.password)
  } else {
    await reauthenticateWithGoogle(user)
  }
  await user.getIdToken(true)
}

export async function requestAccountDeletion(): Promise<AccountDeletionOutcome> {
  try {
    await deleteMe()
    return 'deleted'
  } catch (error) {
    if (isRecentLoginRequiredError(error)) throw error
    return 'incomplete'
  }
}
