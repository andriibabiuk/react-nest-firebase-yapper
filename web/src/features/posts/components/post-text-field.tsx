import { type Control, Controller } from 'react-hook-form'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { characterCount, POST_FIELDS, type PostField, type PostInput, type PostValues } from '../post-schema'

const COUNTER_THRESHOLD = 0.8

type CharacterCounterProps = {
  id: string
  name: PostField
  count: number
}

function CharacterCounter({ id, name, count }: CharacterCounterProps) {
  const { maxLength } = POST_FIELDS[name]

  return (
    <p
      id={id}
      className={cn(
        'ml-auto shrink-0 text-xs text-muted-foreground tabular-nums',
        count > maxLength && 'text-destructive',
      )}
    >
      {count}/{maxLength}
    </p>
  )
}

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

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => {
        const count = characterCount(field.value.trim())
        const showCounter = count >= POST_FIELDS[name].maxLength * COUNTER_THRESHOLD
        const inputProps = {
          ...field,
          id: inputId,
          placeholder,
          'aria-invalid': fieldState.invalid,
          'aria-describedby': showCounter ? counterId : undefined,
        }
        return (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={inputId} className={cn(hideLabel && 'sr-only')}>
              {POST_FIELDS[name].label}
            </FieldLabel>
            {multiline ? <Textarea {...inputProps} className="max-h-80 overflow-y-auto" /> : <Input {...inputProps} />}
            <div className="flex items-start gap-3 empty:hidden">
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              {showCounter && <CharacterCounter id={counterId} name={name} count={count} />}
            </div>
          </Field>
        )
      }}
    />
  )
}
