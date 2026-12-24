import type { ComponentProps, ReactNode } from 'react'
import { type Control, Controller, type FieldPath, type FieldValues } from 'react-hook-form'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'

type FormTextFieldProps<TValues extends FieldValues> = {
  control: Control<TValues>
  name: FieldPath<TValues>
  id: string
  label: string
  labelAction?: ReactNode
  type?: ComponentProps<typeof Input>['type']
  autoComplete?: string
  disabled?: boolean
}

export function FormTextField<TValues extends FieldValues>({
  control,
  name,
  id,
  label,
  labelAction,
  type = 'text',
  autoComplete,
  disabled,
}: FormTextFieldProps<TValues>) {
  const errorId = `${id}-error`

  return (
    <Controller
      name={name}
      control={control}
      disabled={disabled}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          {labelAction ? (
            <div className="flex items-center justify-between gap-2">
              <FieldLabel htmlFor={id}>{label}</FieldLabel>
              {labelAction}
            </div>
          ) : (
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
          )}
          <Input
            {...field}
            id={id}
            type={type}
            autoComplete={autoComplete}
            aria-invalid={fieldState.invalid}
            aria-describedby={fieldState.invalid ? errorId : undefined}
          />
          {fieldState.invalid && <FieldError id={errorId} errors={[fieldState.error]} />}
        </Field>
      )}
    />
  )
}
