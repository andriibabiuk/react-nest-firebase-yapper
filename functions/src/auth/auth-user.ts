import { type Request } from 'express'

export interface AuthUser {
  uid: string
  email: string | null
  emailVerified: boolean
  name: string | null
  picture: string | null
  authTime: number
}

export type AuthenticatedRequest = Request & { user?: AuthUser }
