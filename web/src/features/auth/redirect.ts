import { type Location } from 'react-router'
import { paths } from '@/lib/paths'

export const REDIRECT_PARAM = 'redirect'

const GUEST_ONLY_PATHS = new Set<string>([paths.signIn, paths.signUp])

export function safeRedirectPath(value: string | null): string {
  if (!value?.startsWith('/')) {
    return paths.home
  }
  try {
    const url = new URL(value, window.location.origin)
    if (url.origin !== window.location.origin || GUEST_ONLY_PATHS.has(url.pathname)) {
      return paths.home
    }
    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    return paths.home
  }
}

export function withRedirect(path: string, redirect: string | null): string {
  const target = safeRedirectPath(redirect)
  if (target === paths.home) {
    return path
  }
  return `${path}?${new URLSearchParams({ [REDIRECT_PARAM]: target }).toString()}`
}

export function signInPathFrom(location: Location): string {
  return withRedirect(paths.signIn, `${location.pathname}${location.search}${location.hash}`)
}
