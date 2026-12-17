import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import * as z from 'zod'
import { FormTextField } from '@/components/form/form-text-field'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { type Me, useUpdateMe } from '@/features/me/me-query'
import { firstNameSchema, lastNameSchema, NAME_MAX_LENGTH } from '@/features/me/name-schema'
import { apiErrorMessage, apiValidationFields } from '@/lib/api'

const profileSchema = z.object({
  firstName: firstNameSchema,
  lastName: lastNameSchema,
})

type ProfileInput = z.input<typeof profileSchema>
type ProfileValues = z.output<typeof profileSchema>
type ProfileField = keyof ProfileValues

const FIELD_LABELS: Record<ProfileField, string> = {
  firstName: 'First name',
  lastName: 'Last name',
}

const isProfileField = (field: string): field is ProfileField => Object.hasOwn(FIELD_LABELS, field)

type ProfileFormProps = {
  me: Me
}

export function ProfileForm({ me }: ProfileFormProps) {
  const form = useForm<ProfileInput, unknown, ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { firstName: me.firstName, lastName: me.lastName },
  })
  const { errors } = form.formState
  const values = useWatch({ control: form.control })
  const updateMe = useUpdateMe()

  const changed = values.firstName?.trim() !== me.firstName || values.lastName?.trim() !== me.lastName

  const handleSave = (changes: ProfileValues) => {
    updateMe.mutate(changes, {
      onSuccess: (saved) => {
        form.reset({ firstName: saved.firstName, lastName: saved.lastName })
      },
      onError: (error) => {
        const fields = apiValidationFields(error).filter(isProfileField)
        if (fields.length === 0) {
          form.setError('root', { message: apiErrorMessage(error, 'Could not save your profile. Please try again.') })
          return
        }
        fields.forEach((field, index) => {
          form.setError(
            field,
            { message: `${FIELD_LABELS[field]} must be 1 to ${String(NAME_MAX_LENGTH)} characters.` },
            { shouldFocus: index === 0 },
          )
        })
      },
    })
  }

  return (
    <form noValidate onSubmit={(event) => void form.handleSubmit(handleSave)(event)}>
      <fieldset disabled={updateMe.isPending} className="min-w-0">
        <FieldGroup>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormTextField
              control={form.control}
              name="firstName"
              id="profile-first-name"
              label="First name"
              autoComplete="given-name"
            />
            <FormTextField
              control={form.control}
              name="lastName"
              id="profile-last-name"
              label="Last name"
              autoComplete="family-name"
            />
          </div>
          <Field>
            <FieldLabel htmlFor="profile-email">Email</FieldLabel>
            <Input id="profile-email" type="email" value={me.email ?? ''} readOnly />
            <FieldDescription>Your email address can&apos;t be changed here.</FieldDescription>
          </Field>
          {errors.root?.message && <FieldError>{errors.root.message}</FieldError>}
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={!changed}>
              {updateMe.isPending ? 'Saving...' : 'Save changes'}
            </Button>
            {updateMe.isSuccess && !changed && (
              <p role="status" className="text-sm text-muted-foreground">
                Profile saved.
              </p>
            )}
          </div>
        </FieldGroup>
      </fieldset>
    </form>
  )
}
