import { Timestamp } from 'firebase-admin/firestore'
import { isValidDocumentId } from '../firebase/firestore-document-id.js'

export interface PostCursor {
  createdAt: Timestamp
  id: string
}

export interface HotPostCursor {
  hotScore: number
  id: string
}

const MIN_SECONDS = -62135596800
const MAX_SECONDS = 253402300799
const MAX_NANOSECONDS = 999999999
const POST_CURSOR_KEYS = ['id', 'n', 's']
const HOT_POST_CURSOR_KEYS = ['h', 'id']

function isIntegerInRange(value: unknown, min: number, max: number): value is number {
  return Number.isSafeInteger(value) && (value as number) >= min && (value as number) <= max
}

function hasExactKeys(value: object, keys: string[]): boolean {
  return Object.keys(value).sort().join() === keys.join()
}

function encodeCursorPayload(payload: Record<string, unknown>): string {
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
}

function decodeCursorPayload(value: string, keys: string[]): Record<string, unknown> | null {
  const bytes = Buffer.from(value, 'base64url')
  if (bytes.length === 0 || bytes.toString('base64url') !== value) {
    return null
  }
  let payload: unknown
  try {
    payload = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
  } catch {
    return null
  }
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload) || !hasExactKeys(payload, keys)) {
    return null
  }
  return payload as Record<string, unknown>
}

export function encodePostCursor(cursor: PostCursor): string {
  return encodeCursorPayload({ s: cursor.createdAt.seconds, n: cursor.createdAt.nanoseconds, id: cursor.id })
}

export function decodePostCursor(value: string): PostCursor | null {
  const payload = decodeCursorPayload(value, POST_CURSOR_KEYS)
  if (payload === null) {
    return null
  }
  const { s, n, id } = payload
  if (
    !isIntegerInRange(s, MIN_SECONDS, MAX_SECONDS) ||
    !isIntegerInRange(n, 0, MAX_NANOSECONDS) ||
    typeof id !== 'string' ||
    !isValidDocumentId(id)
  ) {
    return null
  }
  return { createdAt: new Timestamp(s, n), id }
}

export function encodeHotPostCursor(cursor: HotPostCursor): string {
  return encodeCursorPayload({ h: cursor.hotScore, id: cursor.id })
}

export function decodeHotPostCursor(value: string): HotPostCursor | null {
  const payload = decodeCursorPayload(value, HOT_POST_CURSOR_KEYS)
  if (payload === null) {
    return null
  }
  const { h, id } = payload
  if (typeof h !== 'number' || !Number.isFinite(h) || typeof id !== 'string' || !isValidDocumentId(id)) {
    return null
  }
  return { hotScore: h, id }
}
