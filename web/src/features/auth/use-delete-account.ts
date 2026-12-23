import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { User } from 'firebase/auth'
import { useState } from 'react'
import {
  confirmIdentity,
  deleteAccountMutationKey,
  type IdentityProof,
  requestAccountDeletion,
} from './account-deletion'
import { useAuth } from './auth-context'

export function useDeleteAccount(user: User) {
  const queryClient = useQueryClient()
  const { endSession } = useAuth()
  const [identityConfirmed, setIdentityConfirmed] = useState(false)

  const mutation = useMutation({
    mutationKey: deleteAccountMutationKey,
    mutationFn: async (proof: IdentityProof) => {
      setIdentityConfirmed(false)
      await confirmIdentity(user, proof)
      setIdentityConfirmed(true)
      await queryClient.cancelQueries()
      return requestAccountDeletion()
    },
    onSuccess: (outcome) => endSession(outcome === 'deleted' ? 'account-deleted' : 'account-deletion-incomplete'),
  })

  return { ...mutation, identityConfirmed }
}
