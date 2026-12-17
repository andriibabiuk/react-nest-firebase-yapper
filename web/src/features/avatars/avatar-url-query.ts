import { skipToken, useQuery } from '@tanstack/react-query'
import { getDownloadURL, ref, StorageError, StorageErrorCode } from 'firebase/storage'
import { storage } from '@/lib/firebase'

const MAX_RETRIES = 2

const NON_RETRYABLE_CODES = new Set<string>(
  [StorageErrorCode.OBJECT_NOT_FOUND, StorageErrorCode.UNAUTHORIZED, StorageErrorCode.UNAUTHENTICATED].map(
    (code) => `storage/${code}`,
  ),
)

function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof StorageError && NON_RETRYABLE_CODES.has(error.code)) return false
  return failureCount < MAX_RETRIES
}

export function avatarUrlQueryKey(path: string | null) {
  return ['avatar-url', path] as const
}

export function useAvatarUrl(path: string | null) {
  return useQuery({
    queryKey: avatarUrlQueryKey(path),
    queryFn: path === null ? skipToken : () => getDownloadURL(ref(storage, path)),
    staleTime: Infinity,
    gcTime: Infinity,
    retry: shouldRetry,
  })
}
