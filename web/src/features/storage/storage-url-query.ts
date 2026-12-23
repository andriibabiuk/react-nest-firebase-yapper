import { skipToken, useQuery } from '@tanstack/react-query'
import { type StorageErrorCodeName, storageErrorCode } from './storage-errors'

const MAX_RETRIES = 2

const NON_RETRYABLE_CODES = new Set<StorageErrorCodeName>([
  'storage/object-not-found',
  'storage/unauthorized',
  'storage/unauthenticated',
])

function shouldRetry(failureCount: number, error: unknown): boolean {
  const code = storageErrorCode(error)
  if (code && NON_RETRYABLE_CODES.has(code)) return false
  return failureCount < MAX_RETRIES
}

async function fetchStorageUrl(path: string): Promise<string> {
  const { getDownloadURL, ref, storage } = await import('@/lib/firebase-storage')
  return getDownloadURL(ref(storage, path))
}

export function storageUrlQueryKey(path: string | null) {
  return ['storage-url', path] as const
}

export function useStorageUrl(path: string | null) {
  return useQuery({
    queryKey: storageUrlQueryKey(path),
    queryFn: path === null ? skipToken : () => fetchStorageUrl(path),
    staleTime: Infinity,
    gcTime: Infinity,
    retry: shouldRetry,
  })
}
