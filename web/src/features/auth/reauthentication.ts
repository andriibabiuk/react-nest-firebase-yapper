import { EmailAuthProvider, reauthenticateWithCredential, reauthenticateWithPopup, type User } from 'firebase/auth'
import { googleProvider } from './auth-providers'

export async function reauthenticateWithPassword(user: User, password: string): Promise<void> {
  if (user.email === null) throw new Error('Password reauthentication requires an email address.')
  await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password))
}

export async function reauthenticateWithGoogle(user: User): Promise<void> {
  await reauthenticateWithPopup(user, googleProvider)
}
