import { useQueryClient } from '@tanstack/react-query'
import { onIdTokenChanged, signOut } from 'firebase/auth'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { onSessionEnded } from '@/lib/api'
import { auth } from '@/lib/firebase'
import { AuthContext, type AuthState } from './auth-context'

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [state, setState] = useState<AuthState>({
    user: null,
    emailVerified: false,
    loading: true,
    sessionEnded: false,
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
          sessionEnded: user ? false : current.sessionEnded,
        }))
      }),
    [queryClient],
  )

  useEffect(() => {
    const handleSessionEnded = () => {
      setState((current) => ({ ...current, sessionEnded: true }))
      void signOut(auth).finally(() => {
        queryClient.clear()
      })
    }
    return onSessionEnded(handleSessionEnded)
  }, [queryClient])

  return <AuthContext value={state}>{children}</AuthContext>
}
