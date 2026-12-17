import { Button } from '@/components/ui/button'
import { FieldError, FieldSeparator } from '@/components/ui/field'
import type { GoogleSignInState } from '../use-google-sign-in'
import { GoogleIcon } from './google-icon'

type GoogleSignInProps = {
  google: GoogleSignInState
  disabled: boolean
}

export function GoogleSignIn({ google, disabled }: GoogleSignInProps) {
  return (
    <>
      <Button type="button" variant="outline" onClick={google.signIn} disabled={disabled || google.isPending}>
        <GoogleIcon />
        {google.isPending ? 'Connecting to Google...' : 'Continue with Google'}
      </Button>
      {google.errorMessage && <FieldError>{google.errorMessage}</FieldError>}
      <FieldSeparator>or</FieldSeparator>
    </>
  )
}
