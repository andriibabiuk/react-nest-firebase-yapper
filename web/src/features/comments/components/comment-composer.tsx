import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { FieldError } from '@/components/ui/field'
import { useAuth } from '@/features/auth/auth-context'
import { needsEmailVerification } from '@/features/auth/email-verification'
import type { PostRef } from '@/features/posts/post-cache'
import { isPostNotFoundError } from '@/features/posts/post-query'
import { setCommentFormErrors } from '../comment-form-errors'
import { type CommentInput, type CommentValues, commentSchema } from '../comment-schema'
import { useCreateComment } from '../create-comment-mutation'
import { CommentTextField } from './comment-text-field'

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
        setCommentFormErrors(form.setError, error, {
          emailNotVerified: 'Verify your email address before commenting.',
          fallback: 'Could not post your comment. Please try again.',
        })
      },
    })
  }

  const submit = form.handleSubmit(handleComment)

  const handleSubmitShortcut = () => {
    if (pending) return
    void submit()
  }

  return (
    <form noValidate aria-label="New comment" className="flex flex-col gap-3" onSubmit={(event) => void submit(event)}>
      <CommentTextField
        control={form.control}
        id="comment-composer-text"
        label="Comment"
        placeholder="Write a comment..."
        readOnly={pending}
        onSubmitShortcut={handleSubmitShortcut}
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
