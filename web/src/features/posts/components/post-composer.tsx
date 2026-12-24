import { zodResolver } from '@hookform/resolvers/zod'
import { ImagePlusIcon } from 'lucide-react'
import { type ChangeEvent, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { FieldError } from '@/components/ui/field'
import { useAuth } from '@/features/auth/auth-context'
import { needsEmailVerification } from '@/features/auth/email-verification'
import { isUploadCanceled, UPLOAD_CANCELED_MESSAGE } from '@/features/uploads/upload-errors'
import { postPath } from '@/lib/paths'
import { cn } from '@/lib/utils'
import { useCreatePost } from '../create-post-mutation'
import { setPostFormErrors } from '../post-form-errors'
import { POST_IMAGE_FILE_ACCEPT } from '../post-image-policy'
import { saveStatusText, uploadProgressPercent } from '../post-image-upload'
import { type PostInput, type PostValues, postSchema } from '../post-schema'
import { usePostImage } from '../use-post-image'
import { PostImagePreview } from './post-image-preview'
import { PostTextField } from './post-text-field'
import { PostUploadProgress } from './post-upload-progress'

const CARD_CLASS_NAME = 'rounded-xl bg-card p-4 text-card-foreground ring-1 ring-foreground/10'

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
  const uploadProgress = uploadProgressPercent(createPost.status)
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
          setPostFormErrors(form.setError, error, {
            emailNotVerified: 'Verify your email address before posting.',
            fallback: 'Could not publish your post. Please try again.',
          })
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
        <PostImagePreview attachment={image.attachment} error={image.error} onRemove={handleRemoveImage} />
        <PostTextField control={form.control} name="title" idPrefix="post-composer" placeholder="Title" hideLabel />
        <PostTextField
          control={form.control}
          name="text"
          idPrefix="post-composer"
          placeholder="What's on your mind?"
          multiline
          hideLabel
        />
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
          <PostUploadProgress progress={uploadProgress} onCancel={handleCancel} className="mr-auto" />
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
          {pending ? saveStatusText(createPost.status, 'Posting...') : 'Post'}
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
