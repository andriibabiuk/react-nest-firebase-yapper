import { useQueryClient } from '@tanstack/react-query'
import { onIdTokenChanged, signOut, type User } from 'firebase/auth'
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { onSessionEnded } from '@/lib/api'
import { auth } from '@/lib/firebase'
import { isDeletingAccount } from './account-deletion'
import { AuthContext, type AuthState, type SignInNotice } from './auth-context'
import { hasVerifiedEmailToken } from './email-verification'

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [state, setState] = useState<AuthState>({
    user: null,
    emailVerified: false,
    loading: true,
    signInNotice: null,
  })
  const lastUid = useRef<string | null | undefined>(undefined)

  useEffect(() => {
    let latestChange = 0

    const handleTokenChange = async (user: User | null) => {
      const change = ++latestChange
      const uid = user?.uid ?? null
      if (lastUid.current !== undefined && lastUid.current !== uid) {
        queryClient.clear()
      }
      lastUid.current = uid
      const emailVerified = user !== null && (await hasVerifiedEmailToken(user))
      if (change !== latestChange) return
      setState((current) => ({
        user,
        emailVerified,
        loading: false,
        signInNotice: user ? null : current.signInNotice,
      }))
    }

    return onIdTokenChanged(auth, (user) => void handleTokenChange(user))
  }, [queryClient])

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
