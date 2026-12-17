import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { User } from 'firebase/auth'
import { refreshEmailVerification, sendVerificationEmail } from './email-verification'

export function useResendVerificationEmail() {
  return useMutation({ mutationFn: sendVerificationEmail })
}

export function useRefreshEmailVerification() {
  const queryClient = useQueryClient()
  return useMutation({ mutationFn: (user: User) => refreshEmailVerification(user, queryClient) })
}
