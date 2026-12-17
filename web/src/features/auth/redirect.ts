import { type Location } from 'react-router'
import { paths } from '@/lib/paths'

export const REDIRECT_PARAM = 'redirect'

export function safeRedirectPath(value: string | null): string {
  if (!value?.startsWith('/')) {
    return paths.home
  }
  try {
    const url = new URL(value, window.location.origin)
    if (url.origin !== window.location.origin || url.pathname === paths.signIn) {
      return paths.home
    }
    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    return paths.home
  }
}

export function signInPathFrom(location: Location): string {
  const target = `${location.pathname}${location.search}${location.hash}`
  if (target === paths.home) {
    return paths.signIn
  }
  return `${paths.signIn}?${new URLSearchParams({ [REDIRECT_PARAM]: target }).toString()}`
}
