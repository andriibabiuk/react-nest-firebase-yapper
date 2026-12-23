import { zodResolver } from '@hookform/resolvers/zod'
import type { User } from 'firebase/auth'
import { useForm } from 'react-hook-form'
import * as z from 'zod'
import { FormTextField } from '@/components/form/form-text-field'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { FieldError, FieldGroup, FieldSeparator } from '@/components/ui/field'
import { type IdentityProof, isRecentLoginRequiredError } from '../account-deletion'
import { reauthenticationError } from '../auth-errors'
import { hasGoogleProvider, hasPasswordProvider } from '../auth-providers'
import { useDeleteAccount } from '../use-delete-account'
import { GoogleIcon } from './google-icon'

const CONFIRM_AGAIN_MESSAGE = 'Your sign-in is no longer recent. Confirm your identity again to delete your account.'

const deleteAccountSchema = z.object({
  password: z.string().min(1, { error: 'Enter your current password.' }),
})

type DeleteAccountValues = z.infer<typeof deleteAccountSchema>

type DeleteAccountFormProps = {
  user: User
  deleteAccount: ReturnType<typeof useDeleteAccount>
}

function DeleteAccountForm({ user, deleteAccount }: DeleteAccountFormProps) {
  const form = useForm<DeleteAccountValues>({
    resolver: zodResolver(deleteAccountSchema),
    defaultValues: { password: '' },
  })
  const { errors } = form.formState
  const { isPending: pending, variables, identityConfirmed } = deleteAccount
  const pendingMethod = pending ? variables.method : null
  const withPassword = hasPasswordProvider(user)
  const withGoogle = hasGoogleProvider(user)

  const handleConfirm = (proof: IdentityProof) => {
    form.clearErrors()
    deleteAccount.mutate(proof, {
      onError: (error) => {
        if (isRecentLoginRequiredError(error)) {
          form.reset()
          form.setError('root', { message: CONFIRM_AGAIN_MESSAGE })
          return
        }
        const problem = reauthenticationError(error, proof.method)
        if (problem)
          form.setError(problem.field, { message: problem.message }, { shouldFocus: problem.field !== 'root' })
      },
    })
  }

  const handleSubmit = ({ password }: DeleteAccountValues) => {
    handleConfirm({ method: 'password', password })
  }

  const handleGoogle = () => {
    handleConfirm({ method: 'google' })
  }

  const googleLabel = () => {
    if (pendingMethod !== 'google') return 'Continue with Google'
    return identityConfirmed ? 'Deleting...' : 'Connecting to Google...'
  }

  return (
    <form
      noValidate
      className="flex min-w-0 flex-col gap-4"
      onSubmit={(event) => void form.handleSubmit(handleSubmit)(event)}
    >
      <fieldset disabled={pending} className="min-w-0">
        <FieldGroup>
          {withGoogle && (
            <Button type="button" variant="outline" onClick={handleGoogle} disabled={pending}>
              <GoogleIcon />
              {googleLabel()}
            </Button>
          )}
          {withGoogle && withPassword && (
            <FieldSeparator className="*:data-[slot=field-separator-content]:bg-popover">or</FieldSeparator>
          )}
          {withPassword && (
            <>
              <input type="email" name="username" autoComplete="username" value={user.email ?? ''} readOnly hidden />
              <FormTextField
                control={form.control}
                name="password"
                id="delete-account-password"
                label="Current password"
                type="password"
                autoComplete="current-password"
              />
            </>
          )}
          {errors.root?.message && <FieldError>{errors.root.message}</FieldError>}
        </FieldGroup>
      </fieldset>
      <AlertDialogFooter>
        <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
        {withPassword && (
          <Button type="submit" variant="destructive" disabled={pending}>
            {pendingMethod === 'password' ? 'Deleting...' : 'Delete account'}
          </Button>
        )}
      </AlertDialogFooter>
    </form>
  )
}

type DeleteAccountDialogProps = {
  user: User
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function DeleteAccountDialog({ user, open, onOpenChange }: DeleteAccountDialogProps) {
  const deleteAccount = useDeleteAccount(user)

  const handleOpenChange = (nextOpen: boolean) => {
    if (deleteAccount.isPending) return
    onOpenChange(nextOpen)
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete your account?</AlertDialogTitle>
          <AlertDialogDescription>
            Confirm your identity to continue. Your account is deleted as soon as you do, and this cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <DeleteAccountForm user={user} deleteAccount={deleteAccount} />
      </AlertDialogContent>
    </AlertDialog>
  )
}
