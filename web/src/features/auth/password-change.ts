import { EmailAuthProvider, reauthenticateWithCredential, updatePassword, type User } from 'firebase/auth'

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
  const email = user.email
  if (email === null) throw new Error('Password change requires an email address.')
  await reauthenticateWithCredential(user, EmailAuthProvider.credential(email, currentPassword))
  await updatePassword(user, newPassword)
  try {
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(email, newPassword))
    return { sessionRefreshed: true }
  } catch {
    return { sessionRefreshed: false }
  }
}
