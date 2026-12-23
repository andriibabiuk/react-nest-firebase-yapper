import { updatePassword, type User } from 'firebase/auth'
import { reauthenticateWithPassword } from './reauthentication'

export type PasswordChangeRequest = {
  user: User
  currentPassword: string
  newPassword: string
}

export type PasswordChangeResult = {
  sessionRefreshed: boolean
}

export async function changePassword({
  user,
  currentPassword,
  newPassword,
}: PasswordChangeRequest): Promise<PasswordChangeResult> {
  await reauthenticateWithPassword(user, currentPassword)
  await updatePassword(user, newPassword)
  try {
    await reauthenticateWithPassword(user, newPassword)
    return { sessionRefreshed: true }
  } catch {
    return { sessionRefreshed: false }
  }
}
