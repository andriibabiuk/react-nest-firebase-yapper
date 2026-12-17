import { zodResolver } from '@hookform/resolvers/zod'
import type { User } from 'firebase/auth'
import { useForm } from 'react-hook-form'
import * as z from 'zod'
import { FormTextField } from '@/components/form/form-text-field'
import { Button } from '@/components/ui/button'
import { FieldError, FieldGroup } from '@/components/ui/field'
import { passwordChangeError } from '../auth-errors'
import { newPasswordSchema } from '../auth-schemas'
import { useChangePassword } from '../use-change-password'

const passwordChangeFieldsSchema = z.object({
  currentPassword: z.string().min(1, { error: 'Enter your current password.' }),
  newPassword: newPasswordSchema,
  confirmPassword: z.string().min(1, { error: 'Confirm your new password.' }),
})

const passwordChangeSchema = passwordChangeFieldsSchema
  .refine((values) => values.newPassword !== values.currentPassword, {
    error: 'Choose a password that is different from your current one.',
    path: ['newPassword'],
    when: (payload) =>
      passwordChangeFieldsSchema.pick({ currentPassword: true, newPassword: true }).safeParse(payload.value).success,
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    error: 'Passwords do not match.',
    path: ['confirmPassword'],
    when: (payload) =>
      passwordChangeFieldsSchema.pick({ newPassword: true, confirmPassword: true }).safeParse(payload.value).success,
  })

type PasswordChangeValues = z.infer<typeof passwordChangeSchema>

const EMPTY_VALUES: PasswordChangeValues = { currentPassword: '', newPassword: '', confirmPassword: '' }

type PasswordChangeFormProps = {
  user: User
}

export function PasswordChangeForm({ user }: PasswordChangeFormProps) {
  const form = useForm<PasswordChangeValues>({
    resolver: zodResolver(passwordChangeSchema),
    defaultValues: EMPTY_VALUES,
  })
  const { errors, isDirty } = form.formState
  const changePassword = useChangePassword()

  const handleChange = ({ currentPassword, newPassword }: PasswordChangeValues) => {
    changePassword.mutate(
      { user, currentPassword, newPassword },
      {
        onSuccess: () => {
          form.reset(EMPTY_VALUES)
        },
        onError: (error) => {
          const { field, message } = passwordChangeError(error)
          form.setError(field, { message }, { shouldFocus: field !== 'root' })
        },
      },
    )
  }

  const showSuccess = changePassword.isSuccess && !isDirty

  return (
    <form noValidate onSubmit={(event) => void form.handleSubmit(handleChange)(event)}>
      <fieldset disabled={changePassword.isPending} className="min-w-0">
        <FieldGroup>
          <input type="email" name="username" autoComplete="username" value={user.email ?? ''} readOnly hidden />
          <FormTextField
            control={form.control}
            name="currentPassword"
            id="password-change-current"
            label="Current password"
            type="password"
            autoComplete="current-password"
          />
          <FormTextField
            control={form.control}
            name="newPassword"
            id="password-change-new"
            label="New password"
            type="password"
            autoComplete="new-password"
          />
          <FormTextField
            control={form.control}
            name="confirmPassword"
            id="password-change-confirm"
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
          />
          {errors.root?.message && <FieldError>{errors.root.message}</FieldError>}
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit">{changePassword.isPending ? 'Changing password...' : 'Change password'}</Button>
            {showSuccess && (
              <p role="status" className="text-sm text-muted-foreground">
                {changePassword.data.sessionRefreshed
                  ? 'Your password was changed.'
                  : 'Your password was changed. If you are asked to sign in again, use your new password.'}
              </p>
            )}
          </div>
        </FieldGroup>
      </fieldset>
    </form>
  )
}
