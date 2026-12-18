import { zodResolver } from '@hookform/resolvers/zod'
import { ImagePlusIcon } from 'lucide-react'
import { type ChangeEvent, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { FieldError } from '@/components/ui/field'
import { useAuth } from '@/features/auth/auth-context'
import { needsEmailVerification } from '@/features/auth/email-verification'
import { ImagePreparationError } from '@/features/uploads/prepare-image'
import { isUploadCanceled, UPLOAD_CANCELED_MESSAGE } from '@/features/uploads/upload-errors'
import { apiErrorMessage } from '@/lib/api'
import { postPath } from '@/lib/paths'
import { cn } from '@/lib/utils'
import { isEmailNotVerifiedError, postImageErrorMessage, useCreatePost } from '../create-post-mutation'
import { POST_IMAGE_FILE_ACCEPT } from '../post-image-policy'
import { type PostInput, type PostValues, postSchema, setPostFieldErrors } from '../post-schema'
import type { PostSubmitStatus } from '../submit-post'
import { usePostImage } from '../use-post-image'
import { PostImagePreview } from './post-image-preview'
import { PostTextField } from './post-text-field'

const CARD_CLASS_NAME = 'rounded-xl bg-card p-4 text-card-foreground ring-1 ring-foreground/10'

function submitStatusText(status: PostSubmitStatus | null): string {
  if (status?.phase === 'preparing') return 'Preparing image...'
  if (status?.phase === 'uploading') return 'Uploading...'
  return 'Posting...'
}

type PostComposerFormProps = {
  uid: string
}

function PostComposerForm({ uid }: PostComposerFormProps) {
  const form = useForm<PostInput, unknown, PostValues>({
    resolver: zodResolver(postSchema),
    defaultValues: { title: '', text: '' },
  })
  const { errors, isDirty } = form.formState
  const createPost = useCreatePost()
  const image = usePostImage()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const pending = createPost.isPending
  const uploadProgress = createPost.status?.phase === 'uploading' ? Math.round(createPost.status.progress * 100) : null
  const canceled = createPost.isError && isUploadCanceled(createPost.error)

  const handlePost = (values: PostValues) => {
    createPost.mutate(
      { uid, values, image: image.attachment?.prepared ?? null },
      {
        onSuccess: () => {
          form.reset()
          image.clear()
        },
        onError: (error) => {
          if (isUploadCanceled(error) || error instanceof ImagePreparationError) return
          const imageMessage = postImageErrorMessage(error)
          if (imageMessage) form.setError('root', { message: imageMessage })
          if (setPostFieldErrors(form.setError, error) || imageMessage) return
          const message = isEmailNotVerifiedError(error)
            ? 'Verify your email address before posting.'
            : apiErrorMessage(error, 'Could not publish your post. Please try again.')
          form.setError('root', { message })
        },
      },
    )
  }

  const handleChooseImage = () => {
    fileInputRef.current?.click()
  }

  const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    createPost.reset()
    image.select(file)
  }

  const handleRemoveImage = () => {
    image.clear()
  }

  const handleCancel = () => {
    createPost.cancel()
  }

  return (
    <form
      noValidate
      aria-label="New post"
      className={cn(CARD_CLASS_NAME, 'flex flex-col gap-3')}
      onSubmit={(event) => void form.handleSubmit(handlePost)(event)}
    >
      <fieldset disabled={pending} className="flex min-w-0 flex-col gap-3">
        <PostTextField control={form.control} name="title" idPrefix="post-composer" placeholder="Title" hideLabel />
        <PostTextField
          control={form.control}
          name="text"
          idPrefix="post-composer"
          placeholder="What's on your mind?"
          multiline
          hideLabel
        />
        <PostImagePreview attachment={image.attachment} error={image.error} onRemove={handleRemoveImage} />
        {errors.root?.message && <FieldError>{errors.root.message}</FieldError>}
      </fieldset>
      <input
        ref={fileInputRef}
        type="file"
        accept={POST_IMAGE_FILE_ACCEPT}
        onChange={handleImageChange}
        disabled={pending}
        hidden
      />
      <div className="flex flex-wrap items-center justify-end gap-3">
        {uploadProgress !== null ? (
          <div className="mr-auto flex min-w-0 flex-1 items-center gap-3">
            <div
              role="progressbar"
              aria-label="Image upload"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={uploadProgress}
              className="h-1.5 w-full max-w-60 overflow-hidden rounded-full bg-muted"
            >
              <div className="h-full bg-primary transition-[width]" style={{ width: `${String(uploadProgress)}%` }} />
            </div>
            <span className="shrink-0 text-sm text-muted-foreground tabular-nums">{uploadProgress}%</span>
            <Button type="button" variant="ghost" size="sm" onClick={handleCancel}>
              Cancel
            </Button>
          </div>
        ) : canceled ? (
          <p role="status" className="mr-auto text-sm text-muted-foreground">
            {UPLOAD_CANCELED_MESSAGE}
          </p>
        ) : (
          createPost.isSuccess &&
          !isDirty &&
          !image.attachment && (
            <p role="status" className="mr-auto text-sm text-muted-foreground">
              Posted.{' '}
              <Link to={postPath(createPost.data.id)} className="font-medium text-foreground hover:underline">
                View post
              </Link>
            </p>
          )
        )}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={image.attachment ? 'Replace image' : 'Add image'}
          title={image.attachment ? 'Replace image' : 'Add image'}
          onClick={handleChooseImage}
          disabled={pending}
        >
          <ImagePlusIcon aria-hidden />
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? submitStatusText(createPost.status) : 'Post'}
        </Button>
      </div>
    </form>
  )
}

export function PostComposer() {
  const { user, emailVerified } = useAuth()

  if (!user) return null
  if (needsEmailVerification(user, emailVerified)) {
    return (
      <p className={cn(CARD_CLASS_NAME, 'text-sm text-muted-foreground')}>
        Verify your email address to start posting. Use the banner at the top of the page to resend the link or confirm
        you have verified.
      </p>
    )
  }
  return <PostComposerForm key={user.uid} uid={user.uid} />
}
