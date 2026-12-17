import { useQueryClient } from '@tanstack/react-query'
import { onAuthStateChanged } from 'firebase/auth'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { auth } from '@/lib/firebase'
import { AuthContext, type AuthState } from './auth-context'

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [state, setState] = useState<AuthState>({ user: null, loading: true })
  const lastUid = useRef<string | null | undefined>(undefined)

  useEffect(
    () =>
      onAuthStateChanged(auth, (user) => {
        const uid = user?.uid ?? null
        if (lastUid.current !== undefined && lastUid.current !== uid) {
          queryClient.clear()
        }
        lastUid.current = uid
        setState({ user, loading: false })
      }),
    [queryClient],
  )

  return <AuthContext value={state}>{children}</AuthContext>
}
