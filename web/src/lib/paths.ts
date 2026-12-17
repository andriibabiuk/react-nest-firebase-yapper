export const paths = {
  home: '/',
  signIn: '/sign-in',
  signUp: '/sign-up',
  forgotPassword: '/forgot-password',
  settings: '/settings',
  user: '/users/:id',
} as const

export function userPath(id: string): string {
  return `/users/${encodeURIComponent(id)}`
}
