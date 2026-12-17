import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useLocation } from 'react-router'
import * as z from 'zod'
import { FormTextField } from '@/components/form/form-text-field'
import { Button } from '@/components/ui/button'
import { FieldError, FieldGroup } from '@/components/ui/field'
import { passwordResetErrorMessage } from '../auth-errors'
import { emailSchema } from '../auth-schemas'
import { emailFromState } from '../password-reset'
import type { PasswordResetState } from '../use-password-reset'

const forgotPasswordSchema = z.object({
  email: emailSchema,
})

type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>

type ForgotPasswordFormProps = {
  reset: PasswordResetState
}

export function ForgotPasswordForm({ reset }: ForgotPasswordFormProps) {
  const location = useLocation()
  const form = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: emailFromState(location.state) },
  })
  const { errors } = form.formState

  const handleSend = (values: ForgotPasswordValues) => {
    reset.send(values.email, {
      onError: (error) => {
        form.setError('root', { message: passwordResetErrorMessage(error) })
      },
    })
  }

  return (
    <form noValidate onSubmit={(event) => void form.handleSubmit(handleSend)(event)}>
      <fieldset disabled={reset.isPending} className="min-w-0">
        <FieldGroup>
          <FormTextField
            control={form.control}
            name="email"
            id="forgot-password-email"
            label="Email"
            type="email"
            autoComplete="email"
          />
          {errors.root?.message && <FieldError>{errors.root.message}</FieldError>}
          <Button type="submit" disabled={reset.cooldownSeconds > 0}>
            {reset.isPending
              ? 'Sending...'
              : reset.cooldownSeconds > 0
                ? `Send reset link (${String(reset.cooldownSeconds)}s)`
                : 'Send reset link'}
          </Button>
        </FieldGroup>
      </fieldset>
    </form>
  )
}
