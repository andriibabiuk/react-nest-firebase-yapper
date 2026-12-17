import { useQueryClient } from '@tanstack/react-query'
import { type User } from 'firebase/auth'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { isTooManyRequestsError, verificationCheckErrorMessage, verificationEmailErrorMessage } from './auth-errors'
import { useAuth } from './auth-context'
import {
  needsEmailVerification,
  readVerificationEmailSentAt,
  recordVerificationEmailSentAt,
  refreshEmailVerification,
  RESEND_COOLDOWN_MS,
  sendVerificationEmail,
} from './email-verification'

interface Notice {
  tone: 'info' | 'error'
  text: string
}

type PendingAction = 'resend' | 'check' | null

function VerificationBanner({ user }: { user: User }) {
  const queryClient = useQueryClient()
  const [sentAt, setSentAt] = useState(() => readVerificationEmailSentAt(user.uid))
  const [now, setNow] = useState(() => Date.now())
  const [pending, setPending] = useState<PendingAction>(null)
  const [notice, setNotice] = useState<Notice | null>(null)

  const cooldownSeconds = sentAt === null ? 0 : Math.max(0, Math.ceil((sentAt + RESEND_COOLDOWN_MS - now) / 1000))

  useEffect(() => {
    if (cooldownSeconds === 0) {
      return
    }
    const id = window.setInterval(() => {
      setNow(Date.now())
    }, 1000)
    return () => {
      window.clearInterval(id)
    }
  }, [cooldownSeconds])

  useEffect(() => {
    refreshEmailVerification(user, queryClient, { onlyIfVerified: true }).catch(() => undefined)
  }, [user, queryClient])

  function startCooldown(at: number) {
    setSentAt(at)
    setNow(at)
  }

  async function handleResend() {
    setPending('resend')
    setNotice(null)
    try {
      startCooldown(await sendVerificationEmail(user))
      setNotice({ tone: 'info', text: `Verification email sent to ${user.email ?? 'your address'}.` })
    } catch (error) {
      if (isTooManyRequestsError(error)) {
        const at = Date.now()
        recordVerificationEmailSentAt(user.uid, at)
        startCooldown(at)
      }
      setNotice({ tone: 'error', text: verificationEmailErrorMessage(error) })
    } finally {
      setPending(null)
    }
  }

  async function handleCheck() {
    setPending('check')
    setNotice(null)
    try {
      const verified = await refreshEmailVerification(user, queryClient)
      if (!verified) {
        setNotice({
          tone: 'error',
          text: 'Your email is not verified yet. Open the link in the email, then try again.',
        })
      }
    } catch (error) {
      setNotice({ tone: 'error', text: verificationCheckErrorMessage(error) })
    } finally {
      setPending(null)
    }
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
        <Button
          size="sm"
          variant="outline"
          onClick={() => void handleResend()}
          disabled={pending !== null || cooldownSeconds > 0}
        >
          {pending === 'resend'
            ? 'Sending…'
            : cooldownSeconds > 0
              ? `Resend email (${String(cooldownSeconds)}s)`
              : 'Resend email'}
        </Button>
        <Button size="sm" onClick={() => void handleCheck()} disabled={pending !== null}>
          {pending === 'check' ? 'Checking…' : 'I’ve verified'}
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

  if (!user || !needsEmailVerification(user, emailVerified)) {
    return null
  }
  return <VerificationBanner key={user.uid} user={user} />
}
