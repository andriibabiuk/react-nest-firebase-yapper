import { useQueryClient } from '@tanstack/react-query'
import type { User } from 'firebase/auth'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { useAuth } from '../auth-context'
import { isTooManyRequestsError, verificationCheckErrorMessage, verificationEmailErrorMessage } from '../auth-errors'
import {
  needsEmailVerification,
  readVerificationEmailSentAt,
  recordVerificationEmailSentAt,
  refreshEmailVerification,
} from '../email-verification'
import { useCooldown } from '../use-cooldown'
import { useRefreshEmailVerification, useResendVerificationEmail } from '../use-email-verification-mutations'

type Notice = {
  tone: 'info' | 'error'
  text: string
}

function VerificationBanner({ user }: { user: User }) {
  const queryClient = useQueryClient()
  const resend = useResendVerificationEmail()
  const refresh = useRefreshEmailVerification()
  const cooldown = useCooldown(() => readVerificationEmailSentAt(user.uid))
  const [notice, setNotice] = useState<Notice | null>(null)

  const pending = resend.isPending || refresh.isPending
  const cooldownSeconds = cooldown.secondsLeft

  useEffect(() => {
    refreshEmailVerification(user, queryClient, { onlyIfVerified: true }).catch(() => undefined)
  }, [user, queryClient])

  const handleResend = () => {
    setNotice(null)
    resend.mutate(user, {
      onSuccess: (at) => {
        cooldown.start(at)
        setNotice({ tone: 'info', text: `Verification email sent to ${user.email ?? 'your address'}.` })
      },
      onError: (error) => {
        if (isTooManyRequestsError(error)) {
          const at = Date.now()
          recordVerificationEmailSentAt(user.uid, at)
          cooldown.start(at)
        }
        setNotice({ tone: 'error', text: verificationEmailErrorMessage(error) })
      },
    })
  }

  const handleCheck = () => {
    setNotice(null)
    refresh.mutate(user, {
      onSuccess: (verified) => {
        if (verified) return
        setNotice({
          tone: 'error',
          text: 'Your email is not verified yet. Open the link in the email, then try again.',
        })
      },
      onError: (error) => {
        setNotice({ tone: 'error', text: verificationCheckErrorMessage(error) })
      },
    })
  }

  return (
    <section
      aria-labelledby="email-verification-title"
      className="mb-6 space-y-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100"
    >
      <div className="space-y-1">
        <h2 id="email-verification-title" className="font-medium">
          Verify your email address
        </h2>
        <p>
          We sent a verification link to <span className="font-medium">{user.email}</span>. Open it to confirm your
          address, then come back and select “I&apos;ve verified”.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={handleResend} disabled={pending || cooldownSeconds > 0}>
          {resend.isPending
            ? 'Sending...'
            : cooldownSeconds > 0
              ? `Resend email (${String(cooldownSeconds)}s)`
              : 'Resend email'}
        </Button>
        <Button size="sm" onClick={handleCheck} disabled={pending}>
          {refresh.isPending ? 'Checking...' : 'I’ve verified'}
        </Button>
      </div>
      {notice && (
        <p
          role={notice.tone === 'error' ? 'alert' : 'status'}
          className={notice.tone === 'error' ? 'text-destructive' : ''}
        >
          {notice.text}
        </p>
      )}
    </section>
  )
}

export function EmailVerificationBanner() {
  const { user, emailVerified } = useAuth()

  if (!user || !needsEmailVerification(user, emailVerified)) return null
  return <VerificationBanner key={user.uid} user={user} />
}
