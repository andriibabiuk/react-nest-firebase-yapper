import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useForm, useWatch } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FieldError } from '@/components/ui/field'
import { apiErrorMessage } from '@/lib/api'
import { isEmailNotVerifiedError } from '../create-post-mutation'
import { type PostRef, removePostFromCaches } from '../post-cache'
import { isPostNotFoundError, type Post } from '../post-query'
import { type PostInput, type PostValues, postSchema, setPostFieldErrors } from '../post-schema'
import { type PostChanges, useUpdatePost } from '../update-post-mutation'
import { PostTextField } from './post-text-field'

const POST_GONE_MESSAGE = 'This post no longer exists. It may have been deleted.'

function postChanges(post: Post, values: Partial<PostInput>): PostChanges {
  const title = values.title?.trim() ?? post.title
  const text = values.text?.trim() ?? post.text
  return {
    ...(title !== post.title ? { title } : {}),
    ...(text !== post.text ? { text } : {}),
  }
}

type EditPostFormProps = {
  post: Post
  update: ReturnType<typeof useUpdatePost>
  onSaved: () => void
}

function EditPostForm({ post, update, onSaved }: EditPostFormProps) {
  const form = useForm<PostInput, unknown, PostValues>({
    resolver: zodResolver(postSchema),
    defaultValues: { title: post.title, text: post.text },
  })
  const { errors } = form.formState
  const values = useWatch({ control: form.control })
  const pending = update.isPending
  const gone = update.isError && isPostNotFoundError(update.error)
  const changed = Object.keys(postChanges(post, values)).length > 0

  const handleSave = (input: PostValues) => {
    const changes = postChanges(post, input)
    if (Object.keys(changes).length === 0) return
    update.mutate(
      { id: post.id, changes },
      {
        onSuccess: onSaved,
        onError: (error) => {
          if (isPostNotFoundError(error) || setPostFieldErrors(form.setError, error)) return
          const message = isEmailNotVerifiedError(error)
            ? 'Verify your email address before editing.'
            : apiErrorMessage(error, 'Could not save your changes. Please try again.')
          form.setError('root', { message })
        },
      },
    )
  }

  return (
    <form
      noValidate
      className="flex min-w-0 flex-col gap-4"
      onSubmit={(event) => void form.handleSubmit(handleSave)(event)}
    >
      <fieldset disabled={pending || gone} className="flex min-w-0 flex-col gap-3">
        <PostTextField control={form.control} name="title" idPrefix="edit-post" />
        <PostTextField control={form.control} name="text" idPrefix="edit-post" multiline />
      </fieldset>
      {gone ? (
        <FieldError>{POST_GONE_MESSAGE}</FieldError>
      ) : (
        errors.root?.message && <FieldError>{errors.root.message}</FieldError>
      )}
      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />} disabled={pending}>
          {gone ? 'Close' : 'Cancel'}
        </DialogClose>
        {!gone && (
          <Button type="submit" disabled={!changed || pending}>
            {pending ? 'Saving...' : 'Save'}
          </Button>
        )}
      </DialogFooter>
    </form>
  )
}

type EditPostDialogProps = {
  post: Post
  open: boolean
  onOpenChange: (open: boolean) => void
  onGone?: (post: PostRef) => void
}

export function EditPostDialog({ post, open, onOpenChange, onGone }: EditPostDialogProps) {
  const queryClient = useQueryClient()
  const update = useUpdatePost()
  const gone = update.isError && isPostNotFoundError(update.error)

  const handleOpenChange = (nextOpen: boolean) => {
    if (update.isPending) return
    onOpenChange(nextOpen)
    if (nextOpen) return
    update.reset()
    if (gone) void removePostFromCaches(queryClient, post).then(() => onGone?.(post))
  }

  const handleSaved = () => {
    onOpenChange(false)
    update.reset()
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit post</DialogTitle>
          <DialogDescription>Change the title or text. The image stays as it is.</DialogDescription>
        </DialogHeader>
        <EditPostForm post={post} update={update} onSaved={handleSaved} />
      </DialogContent>
    </Dialog>
  )
}
