import { type Request } from 'express'

export interface AuthUser {
  uid: string
  email: string | null
  emailVerified: boolean
  name: string | null
  picture: string | null
}

export type AuthenticatedRequest = Request & { user?: AuthUser }
