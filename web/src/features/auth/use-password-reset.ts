import { type UseMutateFunction, useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { isTooManyRequestsError } from './auth-errors'
import { sendPasswordReset } from './password-reset'
import { REDIRECT_PARAM } from './redirect'
import { useCooldown } from './use-cooldown'

export type PasswordResetState = {
  sentTo: string | null
  send: UseMutateFunction<number, Error, string>
  isPending: boolean
  cooldownSeconds: number
}

export function usePasswordReset(): PasswordResetState {
  const [searchParams] = useSearchParams()
  const redirect = searchParams.get(REDIRECT_PARAM)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const cooldown = useCooldown(null)

  const mutation = useMutation({
    mutationFn: (email: string) => sendPasswordReset({ email, redirect }),
    onSuccess: (sentAt, email) => {
      setSentTo(email)
      cooldown.start(sentAt)
    },
    onError: (error) => {
      if (isTooManyRequestsError(error)) {
        cooldown.start(Date.now())
      }
    },
  })

  return {
    sentTo,
    send: mutation.mutate,
    isPending: mutation.isPending,
    cooldownSeconds: cooldown.secondsLeft,
  }
}
