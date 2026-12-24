import { zodResolver } from '@hookform/resolvers/zod'
import { signInWithEmailAndPassword } from 'firebase/auth'
import { useForm, useWatch } from 'react-hook-form'
import { Link, useLocation, useSearchParams } from 'react-router'
import * as z from 'zod'
import { FormTextField } from '@/components/form/form-text-field'
import { Button } from '@/components/ui/button'
import { FieldError, FieldGroup } from '@/components/ui/field'
import { SESSION_ENDED_MESSAGE } from '@/lib/api'
import { auth } from '@/lib/firebase'
import { paths } from '@/lib/paths'
import { type SignInNotice, useAuth } from '../auth-context'
import { signInErrorMessage } from '../auth-errors'
import { emailSchema } from '../auth-schemas'
import { emailFromState } from '../password-reset'
import { REDIRECT_PARAM, withRedirect } from '../redirect'
import { useGoogleSignIn } from '../use-google-sign-in'
import { GoogleSignIn } from './google-sign-in'

const SIGN_IN_NOTICES: Record<SignInNotice, string | null> = {
  'signed-out': null,
  'session-ended': SESSION_ENDED_MESSAGE,
  'account-deleted': 'Your account has been deleted.',
  'account-deletion-incomplete': 'Your account could not be fully deleted. Sign in again and delete it to finish.',
}

const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, { error: 'Enter your password.' }),
})

type SignInValues = z.infer<typeof signInSchema>

export function SignInForm() {
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const form = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: emailFromState(location.state), password: '' },
  })
  const { isSubmitting, errors } = form.formState
  const email = useWatch({ control: form.control, name: 'email' })
  const google = useGoogleSignIn()
  const { signInNotice } = useAuth()
  const notice = signInNotice && SIGN_IN_NOTICES[signInNotice]

  const handleSignIn = async (values: SignInValues) => {
    try {
      await signInWithEmailAndPassword(auth, values.email, values.password)
    } catch (error) {
      form.setError('root', { message: signInErrorMessage(error) })
    }
  }

  return (
    <FieldGroup>
      {notice && (
        <p role="status" className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
          {notice}
        </p>
      )}
      <GoogleSignIn google={google} disabled={isSubmitting} />
      <form noValidate onSubmit={(event) => void form.handleSubmit(handleSignIn)(event)}>
        <fieldset disabled={google.isPending} className="min-w-0">
          <FieldGroup>
            <FormTextField
              control={form.control}
              name="email"
              id="sign-in-email"
              label="Email"
              type="email"
              autoComplete="email"
            />
            <FormTextField
              control={form.control}
              name="password"
              id="sign-in-password"
              label="Password"
              labelAction={
                <Link
                  to={withRedirect(paths.forgotPassword, searchParams.get(REDIRECT_PARAM))}
                  state={{ email: email.trim() }}
                  className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                >
                  Forgot password?
                </Link>
              }
              type="password"
              autoComplete="current-password"
            />
            {errors.root?.message && <FieldError>{errors.root.message}</FieldError>}
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in...' : 'Sign in'}
            </Button>
          </FieldGroup>
        </fieldset>
      </form>
    </FieldGroup>
  )
}
