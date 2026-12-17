import { Button } from '@/components/ui/button'
import type { SetupFailure } from '../sign-up'

type SignUpIncompleteProps = {
  failures: SetupFailure[]
  retrying: boolean
  onRetry: () => void
  onContinue: () => void
}

export function SignUpIncomplete({ failures, retrying, onRetry, onContinue }: SignUpIncompleteProps) {
  return (
    <div className="space-y-4">
      <div role="alert" className="space-y-2 text-sm">
        <p className="font-medium">Your account was created and you are signed in, but some setup did not finish:</p>
        <ul className="list-disc space-y-1 pl-5 text-destructive">
          {failures.map((failure) => (
            <li key={failure.step}>{failure.message}</li>
          ))}
        </ul>
        <p className="text-muted-foreground">
          Try again now, or continue and finish later. You can resend the verification email from the banner at the top
          of the app.
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <Button onClick={onRetry} disabled={retrying}>
          {retrying ? 'Trying again...' : 'Try again'}
        </Button>
        <Button variant="outline" onClick={onContinue} disabled={retrying}>
          Continue to Yapper
        </Button>
      </div>
    </div>
  )
}
