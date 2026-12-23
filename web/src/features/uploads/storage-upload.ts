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
  const { ref, storage, uploadBytesResumable } = await import('@/lib/firebase-storage')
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
    const { deleteObject, ref, storage } = await import('@/lib/firebase-storage')
    await deleteObject(ref(storage, path))
  } catch {
    return
  }
}
