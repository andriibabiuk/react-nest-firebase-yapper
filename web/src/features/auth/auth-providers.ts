import { EmailAuthProvider, type User } from 'firebase/auth'

export function hasPasswordProvider(user: User): boolean {
  return user.providerData.some((provider) => provider.providerId === EmailAuthProvider.PROVIDER_ID)
}
