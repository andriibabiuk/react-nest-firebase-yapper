import { useQueryClient } from '@tanstack/react-query'
import { onIdTokenChanged, signOut } from 'firebase/auth'
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { onSessionEnded } from '@/lib/api'
import { auth } from '@/lib/firebase'
import { isDeletingAccount } from './account-deletion'
import { AuthContext, type AuthState, type SignInNotice } from './auth-context'

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [state, setState] = useState<AuthState>({
    user: null,
    emailVerified: false,
    loading: true,
    signInNotice: null,
  })
  const lastUid = useRef<string | null | undefined>(undefined)

  useEffect(
    () =>
      onIdTokenChanged(auth, (user) => {
        const uid = user?.uid ?? null
        if (lastUid.current !== undefined && lastUid.current !== uid) {
          queryClient.clear()
        }
        lastUid.current = uid
        setState((current) => ({
          user,
          emailVerified: user?.emailVerified ?? false,
          loading: false,
          signInNotice: user ? null : current.signInNotice,
        }))
      }),
    [queryClient],
  )

  const endSession = useCallback(
    async (notice: SignInNotice) => {
      setState((current) => ({ ...current, signInNotice: notice }))
      try {
        await signOut(auth)
      } finally {
        queryClient.clear()
      }
    },
    [queryClient],
  )

  useEffect(() => {
    const handleSessionEnded = () => {
      if (isDeletingAccount(queryClient)) return
      void endSession('session-ended')
    }
    return onSessionEnded(handleSessionEnded)
  }, [queryClient, endSession])

  return <AuthContext value={{ ...state, endSession }}>{children}</AuthContext>
}
