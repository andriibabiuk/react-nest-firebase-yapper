import type { User } from 'firebase/auth'
import { createContext, use } from 'react'

export type SignInNotice = 'signed-out' | 'session-ended' | 'account-deleted' | 'account-deletion-incomplete'

export type AuthState = {
  user: User | null
  emailVerified: boolean
  loading: boolean
  signInNotice: SignInNotice | null
}

export type AuthContextValue = AuthState & {
  endSession: (notice: SignInNotice) => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const state = use(AuthContext)
  if (!state) throw new Error('useAuth must be used within AuthProvider')
  return state
}
