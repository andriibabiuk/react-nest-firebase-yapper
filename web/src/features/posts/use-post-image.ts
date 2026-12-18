import { useEffect, useRef, useState } from 'react'
import { prepareImage } from '@/features/uploads/prepare-image'
import { uploadErrorMessage } from '@/features/uploads/upload-errors'
import { POST_IMAGE_POLICY, POST_IMAGE_UPLOAD_MESSAGES } from './post-image-policy'

export type PostImageAttachment = {
  prepared: Promise<Blob>
  previewUrl: string | null
}

const PREPARATION_FAILED_MESSAGE = 'This image could not be prepared for upload. Choose a different file.'

export function usePostImage() {
  const [attachment, setAttachment] = useState<PostImageAttachment | null>(null)
  const [error, setError] = useState<string | null>(null)
  const selectionRef = useRef(0)
  const previewUrl = attachment?.previewUrl ?? null

  useEffect(() => {
    if (!previewUrl) return
    return () => {
      URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const select = (file: File) => {
    selectionRef.current += 1
    const selection = selectionRef.current
    const prepared = prepareImage(file, POST_IMAGE_POLICY)
    setError(null)
    setAttachment({ prepared, previewUrl: null })
    prepared.then(
      (blob) => {
        if (selectionRef.current !== selection) return
        setAttachment({ prepared, previewUrl: URL.createObjectURL(blob) })
      },
      (cause: unknown) => {
        if (selectionRef.current !== selection) return
        setAttachment(null)
        setError(uploadErrorMessage(cause, POST_IMAGE_UPLOAD_MESSAGES) ?? PREPARATION_FAILED_MESSAGE)
      },
    )
  }

  const clear = () => {
    selectionRef.current += 1
    setAttachment(null)
    setError(null)
  }

  return { attachment, error, select, clear }
}
