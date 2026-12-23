export const paths = {
  home: '/',
  signIn: '/sign-in',
  signUp: '/sign-up',
  forgotPassword: '/forgot-password',
  settings: '/settings',
  search: '/search',
  user: '/users/:id',
  post: '/posts/:id',
} as const

export function userPath(id: string): string {
  return `/users/${encodeURIComponent(id)}`
}

export function searchPath(q: string): string {
  return `/search?${new URLSearchParams({ q }).toString()}`
}

export function postPath(id: string): string {
  return `/posts/${encodeURIComponent(id)}`
}
