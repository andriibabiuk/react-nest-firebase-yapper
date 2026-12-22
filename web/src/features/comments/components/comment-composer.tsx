import { zodResolver } from '@hookform/resolvers/zod'
import type { KeyboardEvent } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { CharacterCounter } from '@/components/form/character-counter'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/features/auth/auth-context'
import { needsEmailVerification } from '@/features/auth/email-verification'
import type { PostRef } from '@/features/posts/post-cache'
import { isEmailNotVerifiedError } from '@/features/posts/post-form-errors'
import { isPostNotFoundError } from '@/features/posts/post-query'
import { apiErrorMessage, apiValidationFields } from '@/lib/api'
import { characterCount, isNearCharacterLimit } from '@/lib/character-count'
import { COMMENT_TEXT_MAX_LENGTH, type CommentInput, type CommentValues, commentSchema } from '../comment-schema'
import { useCreateComment } from '../create-comment-mutation'

const TEXT_ID = 'comment-composer-text'
const COUNTER_ID = `${TEXT_ID}-count`

type CommentComposerProps = {
  post: PostRef
  onPostGone?: (post: PostRef) => void
}

function CommentComposerForm({ post, onPostGone }: CommentComposerProps) {
  const form = useForm<CommentInput, unknown, CommentValues>({
    resolver: zodResolver(commentSchema),
    defaultValues: { text: '' },
  })
  const { errors } = form.formState
  const createComment = useCreateComment(post, { onPostGone })
  const pending = createComment.isPending

  const handleComment = (values: CommentValues) => {
    createComment.mutate(values, {
      onSuccess: () => {
        form.reset()
      },
      onError: (error) => {
        if (isPostNotFoundError(error)) return
        if (apiValidationFields(error).includes('text')) {
          form.setError(
            'text',
            { message: `Comment must be 1 to ${String(COMMENT_TEXT_MAX_LENGTH)} characters.` },
            { shouldFocus: true },
          )
          return
        }
        const message = isEmailNotVerifiedError(error)
          ? 'Verify your email address before commenting.'
          : apiErrorMessage(error, 'Could not post your comment. Please try again.')
        form.setError('root', { message })
      },
    })
  }

  const submit = form.handleSubmit(handleComment)

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey)) return
    event.preventDefault()
    if (pending) return
    void submit()
  }

  return (
    <form noValidate aria-label="New comment" className="flex flex-col gap-3" onSubmit={(event) => void submit(event)}>
      <Controller
        name="text"
        control={form.control}
        render={({ field, fieldState }) => {
          const count = characterCount(field.value.trim())
          const showCounter = isNearCharacterLimit(count, COMMENT_TEXT_MAX_LENGTH)
          return (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={TEXT_ID} className="sr-only">
                Comment
              </FieldLabel>
              <Textarea
                {...field}
                id={TEXT_ID}
                placeholder="Write a comment..."
                readOnly={pending}
                onKeyDown={handleKeyDown}
                aria-invalid={fieldState.invalid}
                aria-describedby={showCounter ? COUNTER_ID : undefined}
                className="max-h-80 min-h-20 overflow-y-auto"
              />
              <div className="flex items-start gap-3 empty:hidden">
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                {showCounter && <CharacterCounter id={COUNTER_ID} count={count} maxLength={COMMENT_TEXT_MAX_LENGTH} />}
              </div>
            </Field>
          )
        }}
      />
      {errors.root?.message && <FieldError>{errors.root.message}</FieldError>}
      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? 'Posting...' : 'Comment'}
        </Button>
      </div>
    </form>
  )
}

export function CommentComposer({ post, onPostGone }: CommentComposerProps) {
  const { user, emailVerified } = useAuth()

  if (!user) return null
  if (needsEmailVerification(user, emailVerified)) {
    return (
      <p className="text-sm text-muted-foreground">
        Verify your email address to join the conversation. Use the banner at the top of the page to resend the link or
        confirm you have verified.
      </p>
    )
  }
  return <CommentComposerForm key={user.uid} post={post} onPostGone={onPostGone} />
}
