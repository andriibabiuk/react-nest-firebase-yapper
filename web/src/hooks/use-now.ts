import { useSyncExternalStore } from 'react'
import { RELATIVE_TIME_REFRESH_MS } from '@/lib/relative-time'

const listeners = new Set<() => void>()
let now = Date.now()
let timer: number | undefined

const tick = () => {
  now = Date.now()
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  if (listeners.size === 1) {
    now = Date.now()
    timer = window.setInterval(tick, RELATIVE_TIME_REFRESH_MS)
  }
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) window.clearInterval(timer)
  }
}

const getSnapshot = () => now

export function useNow(): number {
  return useSyncExternalStore(subscribe, getSnapshot)
}
