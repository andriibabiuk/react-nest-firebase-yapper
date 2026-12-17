import type { PublicUser } from './user-query'

export const UNNAMED_USER = 'Unnamed user'

const joinedFormat = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' })

export function userFullName(user: Pick<PublicUser, 'firstName' | 'lastName'>): string {
  return `${user.firstName} ${user.lastName}`.trim() || UNNAMED_USER
}

export function joinedLabel(createdAt: string): string | null {
  const date = new Date(createdAt)
  if (Number.isNaN(date.getTime())) return null
  return `Joined ${joinedFormat.format(date)}`
}
