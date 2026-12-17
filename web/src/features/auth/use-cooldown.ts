import { useEffect, useState } from 'react'

export const RESEND_COOLDOWN_MS = 60_000

export type Cooldown = {
  secondsLeft: number
  start: (at: number) => void
}

export function useCooldown(initialStartedAt: number | null | (() => number | null)): Cooldown {
  const [startedAt, setStartedAt] = useState(initialStartedAt)
  const [now, setNow] = useState(() => Date.now())

  const secondsLeft = startedAt === null ? 0 : Math.max(0, Math.ceil((startedAt + RESEND_COOLDOWN_MS - now) / 1000))

  useEffect(() => {
    if (secondsLeft === 0) return
    const id = window.setInterval(() => {
      setNow(Date.now())
    }, 1000)
    return () => {
      window.clearInterval(id)
    }
  }, [secondsLeft])

  const start = (at: number) => {
    setStartedAt(at)
    setNow(at)
  }

  return { secondsLeft, start }
}
