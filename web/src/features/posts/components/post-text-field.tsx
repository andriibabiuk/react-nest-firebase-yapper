import { type Control, Controller } from 'react-hook-form'
import { CharacterCounter } from '@/components/form/character-counter'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { characterCount, isNearCharacterLimit } from '@/lib/character-count'
import { cn } from '@/lib/utils'
import { POST_FIELDS, type PostField, type PostInput, type PostValues } from '../post-schema'

type PostTextFieldProps = {
  control: Control<PostInput, unknown, PostValues>
  name: PostField
  idPrefix: string
  multiline?: boolean
  placeholder?: string
  hideLabel?: boolean
}

export function PostTextField({
  control,
  name,
  idPrefix,
  multiline = false,
  placeholder,
  hideLabel = false,
}: PostTextFieldProps) {
  const inputId = `${idPrefix}-${name}`
  const counterId = `${inputId}-count`
  const errorId = `${inputId}-error`

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => {
        const count = characterCount(field.value.trim())
        const { label, maxLength } = POST_FIELDS[name]
        const showCounter = isNearCharacterLimit(count, maxLength)
        const describedBy = [fieldState.invalid && errorId, showCounter && counterId].filter(Boolean).join(' ')
        const inputProps = {
          ...field,
          id: inputId,
          placeholder,
          'aria-invalid': fieldState.invalid,
          'aria-describedby': describedBy || undefined,
        }
        return (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={inputId} className={cn(hideLabel && 'sr-only')}>
              {label}
            </FieldLabel>
            {multiline ? <Textarea {...inputProps} className="max-h-80 overflow-y-auto" /> : <Input {...inputProps} />}
            <div className="flex items-start gap-3 empty:hidden">
              {fieldState.invalid && <FieldError id={errorId} errors={[fieldState.error]} />}
              {showCounter && <CharacterCounter id={counterId} count={count} maxLength={maxLength} />}
            </div>
          </Field>
        )
      }}
    />
  )
}
