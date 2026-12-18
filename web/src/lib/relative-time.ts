const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const WEEK = 7 * DAY

const fullDateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'full', timeStyle: 'short' })
const sameYearFormat = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })
const otherYearFormat = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' })

export const RELATIVE_TIME_REFRESH_MS = MINUTE

function parseDate(value: string): Date | null {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

export function relativeTimeLabel(value: string, now: number): string | null {
  const date = parseDate(value)
  if (!date) return null
  const elapsed = Math.max(0, now - date.getTime())
  if (elapsed < MINUTE) return 'just now'
  if (elapsed < HOUR) return `${String(Math.floor(elapsed / MINUTE))} min ago`
  if (elapsed < DAY) return `${String(Math.floor(elapsed / HOUR))} hr ago`
  if (elapsed < WEEK) {
    const days = Math.floor(elapsed / DAY)
    return days === 1 ? '1 day ago' : `${String(days)} days ago`
  }
  const sameYear = date.getFullYear() === new Date(now).getFullYear()
  return (sameYear ? sameYearFormat : otherYearFormat).format(date)
}

export function fullDateLabel(value: string): string | null {
  const date = parseDate(value)
  return date ? fullDateFormat.format(date) : null
}
