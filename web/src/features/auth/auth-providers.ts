import { EmailAuthProvider, GoogleAuthProvider, type User } from 'firebase/auth'

export const googleProvider = new GoogleAuthProvider()
googleProvider.setCustomParameters({ prompt: 'select_account' })

export function hasPasswordProvider(user: User): boolean {
  return user.providerData.some((provider) => provider.providerId === EmailAuthProvider.PROVIDER_ID)
}

export function hasGoogleProvider(user: User): boolean {
  return user.providerData.some((provider) => provider.providerId === GoogleAuthProvider.PROVIDER_ID)
}
