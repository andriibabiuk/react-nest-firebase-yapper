import { type Request } from 'express'

export interface AuthUser {
  uid: string
  email: string | null
  emailVerified: boolean
}

export type AuthenticatedRequest = Request & { user?: AuthUser }
