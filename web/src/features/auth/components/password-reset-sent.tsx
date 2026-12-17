import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Button, buttonVariants } from '@/components/ui/button'
import { FieldError } from '@/components/ui/field'
import { paths } from '@/lib/paths'
import { passwordResetErrorMessage } from '../auth-errors'
import { REDIRECT_PARAM, withRedirect } from '../redirect'
import type { PasswordResetState } from '../use-password-reset'

type Notice = {
  tone: 'info' | 'error'
  text: string
}

type PasswordResetSentProps = {
  email: string
  reset: PasswordResetState
}

export function PasswordResetSent({ email, reset }: PasswordResetSentProps) {
  const [searchParams] = useSearchParams()
  const [notice, setNotice] = useState<Notice | null>(null)
  const { cooldownSeconds } = reset

  const handleSendAgain = () => {
    setNotice(null)
    reset.send(email, {
      onSuccess: () => {
        setNotice({ tone: 'info', text: 'We sent another link. It can take a minute to arrive.' })
      },
      onError: (error) => {
        setNotice({ tone: 'error', text: passwordResetErrorMessage(error) })
      },
    })
  }

  return (
    <div className="flex flex-col gap-4 text-sm">
      <p role="status">
        If an account exists for <span className="font-medium break-all">{email}</span>, we sent a link to reset your
        password.
      </p>
      <p className="text-muted-foreground">
        Open the link in the email to choose a new password, then sign in. If it doesn&apos;t arrive, check your spam
        folder.
      </p>
      {notice?.tone === 'info' && <p role="status">{notice.text}</p>}
      {notice?.tone === 'error' && <FieldError>{notice.text}</FieldError>}
      <div className="flex flex-col gap-2">
        <Link
          to={withRedirect(paths.signIn, searchParams.get(REDIRECT_PARAM))}
          state={{ email }}
          className={buttonVariants()}
        >
          Back to sign in
        </Link>
        <Button variant="outline" onClick={handleSendAgain} disabled={reset.isPending || cooldownSeconds > 0}>
          {reset.isPending
            ? 'Sending...'
            : cooldownSeconds > 0
              ? `Send again (${String(cooldownSeconds)}s)`
              : 'Send again'}
        </Button>
      </div>
    </div>
  )
}
