import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { uploadErrorMessage } from '@/features/uploads/upload-errors'
import { ApiError, apiValidationFields } from '@/lib/api'
import { POST_IMAGE_REJECTED_MESSAGE, POST_IMAGE_UPLOAD_MESSAGES } from './post-image-policy'
import { postQueryKey } from './post-query'
import type { PostValues } from './post-schema'
import { type PostSubmitStatus, submitPost } from './submit-post'
import { userPostsQueryKey } from './user-posts-query'

type CreatePostInput = {
  uid: string
  values: PostValues
  image: Promise<Blob> | null
}

export function useCreatePost() {
  const queryClient = useQueryClient()
  const [status, setStatus] = useState<PostSubmitStatus | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  const mutation = useMutation({
    mutationFn: ({ uid, values, image }: CreatePostInput) => {
      const controller = new AbortController()
      abortRef.current = controller
      return submitPost({ uid, values, image, signal: controller.signal, onStatus: setStatus })
    },
    onSuccess: (post) => {
      queryClient.setQueryData(postQueryKey(post.id), post)
      void queryClient.invalidateQueries({ queryKey: userPostsQueryKey(post.author.uid) })
    },
    onSettled: () => {
      abortRef.current = null
      setStatus(null)
    },
  })

  const cancel = () => {
    abortRef.current?.abort()
  }

  return { ...mutation, status, cancel }
}

export function isEmailNotVerifiedError(error: unknown): boolean {
  return error instanceof ApiError && error.code === 'EMAIL_NOT_VERIFIED'
}

export function postImageErrorMessage(error: unknown): string | null {
  const uploadMessage = uploadErrorMessage(error, POST_IMAGE_UPLOAD_MESSAGES)
  if (uploadMessage !== null) return uploadMessage
  if (apiValidationFields(error).includes('imagePath')) return POST_IMAGE_REJECTED_MESSAGE
  return null
}
