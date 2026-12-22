import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useForm, useWatch } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { FieldError } from '@/components/ui/field'
import type { PostRef } from '@/features/posts/post-cache'
import { isPostNotFoundError } from '@/features/posts/post-query'
import { setCommentFormErrors } from '../comment-form-errors'
import { type CommentInput, type CommentValues, commentSchema } from '../comment-schema'
import { type Comment, isCommentNotFoundError } from '../comments-query'
import { removeDeletedComment } from '../delete-comment-mutation'
import { useUpdateComment } from '../update-comment-mutation'
import { CommentTextField } from './comment-text-field'

const COMMENT_GONE_MESSAGE = 'This comment no longer exists. It may have been deleted.'

type CommentEditorProps = {
  comment: Comment
  post: PostRef
  onClose: () => void
  onPostGone?: (post: PostRef) => void
}

export function CommentEditor({ comment, post, onClose, onPostGone }: CommentEditorProps) {
  const queryClient = useQueryClient()
  const form = useForm<CommentInput, unknown, CommentValues>({
    resolver: zodResolver(commentSchema),
    defaultValues: { text: comment.text },
  })
  const { errors } = form.formState
  const text = useWatch({ control: form.control, name: 'text' })
  const update = useUpdateComment({ comment, post, onPostGone })
  const pending = update.isPending
  const gone = update.isError && isCommentNotFoundError(update.error)
  const changed = text.trim() !== comment.text

  const handleSave = (values: CommentValues) => {
    if (values.text === comment.text) return
    update.mutate(values, {
      onSuccess: onClose,
      onError: (error) => {
        if (isPostNotFoundError(error) || isCommentNotFoundError(error)) return
        setCommentFormErrors(form.setError, error, {
          emailNotVerified: 'Verify your email address before editing.',
          fallback: 'Could not save your comment. Please try again.',
        })
      },
    })
  }

  const submit = form.handleSubmit(handleSave)

  const handleSubmitShortcut = () => {
    if (pending || gone || !changed) return
    void submit()
  }

  const handleCancel = () => {
    if (pending) return
    onClose()
    if (gone) void removeDeletedComment(queryClient, comment)
  }

  return (
    <form noValidate aria-label="Edit comment" className="flex flex-col gap-3" onSubmit={(event) => void submit(event)}>
      <CommentTextField
        control={form.control}
        id={`comment-${comment.id}-text`}
        label="Edit comment"
        readOnly={pending || gone}
        focusOnMount
        onSubmitShortcut={handleSubmitShortcut}
        onCancel={handleCancel}
      />
      {gone ? (
        <FieldError>{COMMENT_GONE_MESSAGE}</FieldError>
      ) : (
        errors.root?.message && <FieldError>{errors.root.message}</FieldError>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" size="sm" onClick={handleCancel} disabled={pending}>
          {gone ? 'Close' : 'Cancel'}
        </Button>
        {!gone && (
          <Button type="submit" size="sm" disabled={!changed || pending}>
            {pending ? 'Saving...' : 'Save'}
          </Button>
        )}
      </div>
    </form>
  )
}
