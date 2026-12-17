import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import * as z from 'zod'
import { FormTextField } from '@/components/form/form-text-field'
import { Button } from '@/components/ui/button'
import { FieldError, FieldGroup } from '@/components/ui/field'
import { firstNameSchema, lastNameSchema } from '@/features/me/name-schema'
import { emailSchema, newPasswordSchema } from '../auth-schemas'
import type { SignUpCredentials } from '../use-sign-up'

const signUpFieldsSchema = z.object({
  firstName: firstNameSchema,
  lastName: lastNameSchema,
  email: emailSchema,
  password: newPasswordSchema,
  confirmPassword: z.string().min(1, { error: 'Confirm your password.' }),
})

const signUpSchema = signUpFieldsSchema.refine((values) => values.password === values.confirmPassword, {
  error: 'Passwords do not match.',
  path: ['confirmPassword'],
  when: (payload) =>
    signUpFieldsSchema.pick({ password: true, confirmPassword: true }).safeParse(payload.value).success,
})

type SignUpInput = z.input<typeof signUpSchema>
type SignUpValues = z.output<typeof signUpSchema>

type SignUpFormProps = {
  onSignUp: (credentials: SignUpCredentials) => Promise<string | null>
}

export function SignUpForm({ onSignUp }: SignUpFormProps) {
  const form = useForm<SignUpInput, unknown, SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { firstName: '', lastName: '', email: '', password: '', confirmPassword: '' },
  })
  const { isSubmitting, errors } = form.formState

  const handleSignUp = async ({ firstName, lastName, email, password }: SignUpValues) => {
    const error = await onSignUp({ firstName, lastName, email, password })
    if (error) {
      form.setError('root', { message: error })
    }
  }

  return (
    <form noValidate onSubmit={(event) => void form.handleSubmit(handleSignUp)(event)}>
      <FieldGroup>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormTextField
            control={form.control}
            name="firstName"
            id="sign-up-first-name"
            label="First name"
            autoComplete="given-name"
          />
          <FormTextField
            control={form.control}
            name="lastName"
            id="sign-up-last-name"
            label="Last name"
            autoComplete="family-name"
          />
        </div>
        <FormTextField
          control={form.control}
          name="email"
          id="sign-up-email"
          label="Email"
          type="email"
          autoComplete="email"
        />
        <FormTextField
          control={form.control}
          name="password"
          id="sign-up-password"
          label="Password"
          type="password"
          autoComplete="new-password"
        />
        <FormTextField
          control={form.control}
          name="confirmPassword"
          id="sign-up-confirm-password"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
        />
        {errors.root?.message && <FieldError>{errors.root.message}</FieldError>}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Creating account...' : 'Create account'}
        </Button>
      </FieldGroup>
    </form>
  )
}
