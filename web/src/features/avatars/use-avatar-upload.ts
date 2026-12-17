import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { setMeQueryData } from '@/features/me/me-query'
import { type AvatarUploadStatus, uploadAvatar } from './avatar-upload'

type AvatarUploadInput = {
  uid: string
  file: File
}

export function useAvatarUpload() {
  const queryClient = useQueryClient()
  const [status, setStatus] = useState<AvatarUploadStatus | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  const mutation = useMutation({
    mutationFn: ({ uid, file }: AvatarUploadInput) => {
      const controller = new AbortController()
      abortRef.current = controller
      return uploadAvatar({ uid, file, signal: controller.signal, onStatus: setStatus })
    },
    onSuccess: (me) => setMeQueryData(queryClient, me),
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
