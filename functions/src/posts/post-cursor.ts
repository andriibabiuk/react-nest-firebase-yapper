import { Timestamp } from 'firebase-admin/firestore'
import { isValidDocumentId } from '../firebase/firestore-document-id.js'

export interface PostCursor {
  createdAt: Timestamp
  id: string
}

interface PostCursorPayload {
  s: number
  n: number
  id: string
}

const MIN_SECONDS = -62135596800
const MAX_SECONDS = 253402300799
const MAX_NANOSECONDS = 999999999
const PAYLOAD_KEYS = ['id', 'n', 's']

function isIntegerInRange(value: unknown, min: number, max: number): value is number {
  return Number.isSafeInteger(value) && (value as number) >= min && (value as number) <= max
}

function hasExactKeys(value: object): boolean {
  return Object.keys(value).sort().join() === PAYLOAD_KEYS.join()
}

export function encodePostCursor(cursor: PostCursor): string {
  const payload: PostCursorPayload = { s: cursor.createdAt.seconds, n: cursor.createdAt.nanoseconds, id: cursor.id }
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
}

export function decodePostCursor(value: string): PostCursor | null {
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
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload) || !hasExactKeys(payload)) {
    return null
  }
  const { s, n, id } = payload as Record<string, unknown>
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
