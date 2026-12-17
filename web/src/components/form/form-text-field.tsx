import { type ComponentProps } from 'react'
import { type Control, Controller, type FieldPath, type FieldValues } from 'react-hook-form'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'

interface FormTextFieldProps<TValues extends FieldValues> {
  control: Control<TValues>
  name: FieldPath<TValues>
  id: string
  label: string
  type?: ComponentProps<typeof Input>['type']
  autoComplete?: string
  disabled?: boolean
}

export function FormTextField<TValues extends FieldValues>({
  control,
  name,
  id,
  label,
  type = 'text',
  autoComplete,
  disabled,
}: FormTextFieldProps<TValues>) {
  return (
    <Controller
      name={name}
      control={control}
      disabled={disabled}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={id}>{label}</FieldLabel>
          <Input {...field} id={id} type={type} autoComplete={autoComplete} aria-invalid={fieldState.invalid} />
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  )
}
