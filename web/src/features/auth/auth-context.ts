import type { User } from 'firebase/auth'
import { createContext, use } from 'react'

export type AuthState = {
  user: User | null
  emailVerified: boolean
  loading: boolean
  sessionEnded: boolean
}

export const AuthContext = createContext<AuthState | null>(null)

export function useAuth(): AuthState {
  const state = use(AuthContext)
  if (!state) throw new Error('useAuth must be used within AuthProvider')
  return state
}
