import { zodResolver } from '@hookform/resolvers/zod'
import { signInWithEmailAndPassword } from 'firebase/auth'
import { useForm } from 'react-hook-form'
import * as z from 'zod'
import { FormTextField } from '@/components/form/form-text-field'
import { Button } from '@/components/ui/button'
import { FieldError, FieldGroup } from '@/components/ui/field'
import { auth } from '@/lib/firebase'
import { signInErrorMessage } from '../auth-errors'
import { emailSchema } from '../auth-schemas'
import { useGoogleSignIn } from '../use-google-sign-in'
import { GoogleSignIn } from './google-sign-in'

const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, { error: 'Enter your password.' }),
})

type SignInValues = z.infer<typeof signInSchema>

export function SignInForm() {
  const form = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
  })
  const { isSubmitting, errors } = form.formState
  const google = useGoogleSignIn()

  const handleSignIn = async (values: SignInValues) => {
    try {
      await signInWithEmailAndPassword(auth, values.email, values.password)
    } catch (error) {
      form.setError('root', { message: signInErrorMessage(error) })
    }
  }

  return (
    <FieldGroup>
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
