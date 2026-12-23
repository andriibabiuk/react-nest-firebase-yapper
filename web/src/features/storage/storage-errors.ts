import { FirebaseError } from 'firebase/app'
import type { StorageErrorCode } from 'firebase/storage'

export type StorageErrorCodeName = `storage/${StorageErrorCode}`

export function storageErrorCode(error: unknown): StorageErrorCodeName | null {
  if (!(error instanceof FirebaseError) || !error.code.startsWith('storage/')) return null
  return error.code as StorageErrorCodeName
}
