import { type KeyboardEvent, useEffect, useRef } from 'react'
import { type Control, Controller } from 'react-hook-form'
import { CharacterCounter } from '@/components/form/character-counter'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'
import { characterCount, isNearCharacterLimit } from '@/lib/character-count'
import { COMMENT_TEXT_MAX_LENGTH, type CommentInput, type CommentValues } from '../comment-schema'

type CommentTextFieldProps = {
  control: Control<CommentInput, unknown, CommentValues>
  id: string
  label: string
  placeholder?: string
  readOnly?: boolean
  focusOnMount?: boolean
  onSubmitShortcut: () => void
  onCancel?: () => void
}

export function CommentTextField({
  control,
  id,
  label,
  placeholder,
  readOnly = false,
  focusOnMount = false,
  onSubmitShortcut,
  onCancel,
}: CommentTextFieldProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const counterId = `${id}-count`
  const errorId = `${id}-error`

  useEffect(() => {
    const textarea = textareaRef.current
    if (!focusOnMount || !textarea) return
    textarea.focus()
    textarea.setSelectionRange(textarea.value.length, textarea.value.length)
  }, [focusOnMount])

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Escape' && onCancel) {
      event.preventDefault()
      onCancel()
      return
    }
    if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey)) return
    event.preventDefault()
    onSubmitShortcut()
  }

  return (
    <Controller
      name="text"
      control={control}
      render={({ field, fieldState }) => {
        const count = characterCount(field.value.trim())
        const showCounter = isNearCharacterLimit(count, COMMENT_TEXT_MAX_LENGTH)
        const describedBy = [fieldState.invalid && errorId, showCounter && counterId].filter(Boolean).join(' ')
        return (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={id} className="sr-only">
              {label}
            </FieldLabel>
            <Textarea
              {...field}
              ref={(element) => {
                field.ref(element)
                textareaRef.current = element
              }}
              id={id}
              placeholder={placeholder}
              readOnly={readOnly}
              onKeyDown={handleKeyDown}
              aria-invalid={fieldState.invalid}
              aria-describedby={describedBy || undefined}
              className="max-h-80 min-h-20 overflow-y-auto"
            />
            <div className="flex items-start gap-3 empty:hidden">
              {fieldState.invalid && <FieldError id={errorId} errors={[fieldState.error]} />}
              {showCounter && <CharacterCounter id={counterId} count={count} maxLength={COMMENT_TEXT_MAX_LENGTH} />}
            </div>
          </Field>
        )
      }}
    />
  )
}
