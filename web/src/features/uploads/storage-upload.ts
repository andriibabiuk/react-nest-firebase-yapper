import { deleteObject, ref, uploadBytesResumable } from 'firebase/storage'
import { storage } from '@/lib/firebase'

type UploadStorageFileOptions = {
  signal: AbortSignal
  onProgress: (progress: number) => void
}

export async function uploadStorageFile(
  path: string,
  file: Blob,
  { signal, onProgress }: UploadStorageFileOptions,
): Promise<void> {
  signal.throwIfAborted()
  const task = uploadBytesResumable(ref(storage, path), file, { contentType: file.type })
  const handleAbort = () => {
    task.cancel()
  }
  signal.addEventListener('abort', handleAbort, { once: true })
  try {
    await new Promise<void>((resolve, reject) => {
      task.on(
        'state_changed',
        (snapshot) => {
          onProgress(snapshot.totalBytes > 0 ? snapshot.bytesTransferred / snapshot.totalBytes : 0)
        },
        reject,
        resolve,
      )
    })
  } finally {
    signal.removeEventListener('abort', handleAbort)
  }
}

export async function deleteStorageFileQuietly(path: string): Promise<void> {
  try {
    await deleteObject(ref(storage, path))
  } catch {
    return
  }
}
