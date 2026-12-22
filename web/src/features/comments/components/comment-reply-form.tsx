import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { FieldError } from '@/components/ui/field'
import type { PostRef } from '@/features/posts/post-cache'
import { isPostNotFoundError, postQueryKey } from '@/features/posts/post-query'
import { userFullName } from '@/features/users/user-display'
import { removeDeletedComment } from '../comment-cache'
import { setCommentFormErrors } from '../comment-form-errors'
import { type CommentInput, type CommentValues, commentSchema } from '../comment-schema'
import { type Comment, commentRepliesQueryKey, isCommentNotFoundError, postCommentsQueryKey } from '../comments-query'
import { useCreateReply } from '../create-comment-mutation'
import { CommentTextField } from './comment-text-field'

const THREAD_GONE_MESSAGE = 'This thread no longer exists. It may have been deleted.'
const REPLY_GONE_MESSAGE = 'This reply no longer exists. It may have been deleted.'

const replyPrefill = (target: Comment) => (target.parentId === null ? '' : `@${userFullName(target.author)} `)

type CommentReplyFormProps = {
  thread: Comment
  target: Comment
  post: PostRef
  onClose: () => void
  onPostGone?: (post: PostRef) => void
}

export function CommentReplyForm({ thread, target, post, onClose, onPostGone }: CommentReplyFormProps) {
  const queryClient = useQueryClient()
  const form = useForm<CommentInput, unknown, CommentValues>({
    resolver: zodResolver(commentSchema),
    defaultValues: { text: replyPrefill(target) },
  })
  const { errors } = form.formState
  const createReply = useCreateReply(post, { onPostGone })
  const pending = createReply.isPending
  const gone = createReply.isError && isCommentNotFoundError(createReply.error)
  const targetIsThread = target.id === thread.id

  const handleReply = (values: CommentValues) => {
    createReply.mutate(
      { values, parentId: target.id },
      {
        onSuccess: onClose,
        onError: (error) => {
          if (isPostNotFoundError(error) || isCommentNotFoundError(error)) return
          setCommentFormErrors(form.setError, error, {
            emailNotVerified: 'Verify your email address before replying.',
            fallback: 'Could not post your reply. Please try again.',
          })
        },
      },
    )
  }

  const submit = form.handleSubmit(handleReply)

  const handleSubmitShortcut = () => {
    if (pending || gone) return
    void submit()
  }

  const handleCancel = () => {
    if (pending) return
    onClose()
    if (!gone) return
    if (targetIsThread) return void removeDeletedComment(queryClient, thread)
    void removeDeletedComment(queryClient, target).then(() =>
      Promise.all(
        [postCommentsQueryKey(post.id), commentRepliesQueryKey(post.id, thread.id), postQueryKey(post.id)].map(
          (queryKey) => queryClient.invalidateQueries({ queryKey, exact: true }),
        ),
      ),
    )
  }

  return (
    <form
      noValidate
      aria-label={`Reply to ${userFullName(target.author)}`}
      className="flex flex-col gap-3"
      onSubmit={(event) => void submit(event)}
    >
      <CommentTextField
        control={form.control}
        id={`comment-${thread.id}-reply-text`}
        label={`Reply to ${userFullName(target.author)}`}
        placeholder="Write a reply..."
        readOnly={pending || gone}
        focusOnMount
        onSubmitShortcut={handleSubmitShortcut}
        onCancel={handleCancel}
      />
      {gone ? (
        <FieldError>{targetIsThread ? THREAD_GONE_MESSAGE : REPLY_GONE_MESSAGE}</FieldError>
      ) : (
        errors.root?.message && <FieldError>{errors.root.message}</FieldError>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" size="sm" onClick={handleCancel} disabled={pending}>
          {gone ? 'Close' : 'Cancel'}
        </Button>
        {!gone && (
          <Button type="submit" size="sm" disabled={pending}>
            {pending ? 'Replying...' : 'Reply'}
          </Button>
        )}
      </div>
    </form>
  )
}
