import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { ImagePlusIcon, ImageUpIcon, Trash2Icon } from 'lucide-react'
import { type ChangeEvent, useRef, useState } from 'react'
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
import { FieldError, FieldLegend, FieldSet } from '@/components/ui/field'
import { isUploadCanceled, UPLOAD_CANCELED_MESSAGE } from '@/features/uploads/upload-errors'
import { type PostRef, removePostFromCaches } from '../post-cache'
import { setPostFormErrors } from '../post-form-errors'
import { POST_IMAGE_FILE_ACCEPT } from '../post-image-policy'
import { saveStatusText, uploadProgressPercent } from '../post-image-upload'
import { isPostNotFoundError, type Post } from '../post-query'
import { type PostInput, type PostValues, postSchema } from '../post-schema'
import { useUpdatePost } from '../update-post-mutation'
import { usePostImage } from '../use-post-image'
import { PostImage } from './post-image'
import { PostImagePreview } from './post-image-preview'
import { PostTextField } from './post-text-field'
import { PostUploadProgress } from './post-upload-progress'

const POST_GONE_MESSAGE = 'This post no longer exists. It may have been deleted.'

function textChanges(post: Post, values: Partial<PostInput>): Partial<PostValues> {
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
  const image = usePostImage()
  const [currentRemoved, setCurrentRemoved] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const pending = update.isPending
  const gone = update.isError && isPostNotFoundError(update.error)
  const canceled = update.isError && isUploadCanceled(update.error)
  const uploadProgress = uploadProgressPercent(update.status)
  const currentImagePath = currentRemoved ? null : post.imagePath
  const removeImage = post.imagePath !== null && currentRemoved && !image.attachment
  const hasImage = image.attachment !== null || currentImagePath !== null
  const changed = Object.keys(textChanges(post, values)).length > 0 || image.attachment !== null || removeImage

  const handleSave = (input: PostValues) => {
    const changes = textChanges(post, input)
    const newImage = image.attachment?.prepared ?? null
    if (Object.keys(changes).length === 0 && !newImage && !removeImage) return
    update.mutate(
      { post, changes, image: newImage, removeImage },
      {
        onSuccess: onSaved,
        onError: (error) => {
          if (isPostNotFoundError(error)) return
          setPostFormErrors(form.setError, error, {
            emailNotVerified: 'Verify your email address before editing.',
            fallback: 'Could not save your changes. Please try again.',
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
    update.reset()
    setCurrentRemoved(false)
    image.select(file)
  }

  const handleRemoveImage = () => {
    const hadNewImage = image.attachment !== null
    image.clear()
    if (hadNewImage) return
    setCurrentRemoved(true)
  }

  const handleCancelUpload = () => {
    update.cancel()
  }

  return (
    <form
      noValidate
      className="flex min-w-0 flex-col gap-4"
      onSubmit={(event) => void form.handleSubmit(handleSave)(event)}
    >
      <fieldset disabled={pending || gone} className="flex min-w-0 flex-col gap-3">
        <FieldSet className="min-w-0 gap-2">
          <FieldLegend variant="label">Image</FieldLegend>
          {currentImagePath && !image.attachment && <PostImage path={currentImagePath} alt="Current image" />}
          <PostImagePreview attachment={image.attachment} error={image.error} onRemove={handleRemoveImage} />
          {removeImage && <p className="text-sm text-muted-foreground">The image will be removed when you save.</p>}
          <div className="flex flex-wrap gap-2">
            {hasImage ? (
              <>
                <Button type="button" variant="outline" size="sm" onClick={handleChooseImage}>
                  <ImageUpIcon aria-hidden />
                  Replace
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={handleRemoveImage}>
                  <Trash2Icon aria-hidden />
                  Remove
                </Button>
              </>
            ) : (
              <Button type="button" variant="outline" size="sm" onClick={handleChooseImage}>
                <ImagePlusIcon aria-hidden />
                Add image
              </Button>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept={POST_IMAGE_FILE_ACCEPT}
            onChange={handleImageChange}
            disabled={pending || gone}
            hidden
          />
        </FieldSet>
        <PostTextField control={form.control} name="title" idPrefix="edit-post" />
        <PostTextField control={form.control} name="text" idPrefix="edit-post" multiline />
      </fieldset>
      {gone ? (
        <FieldError>{POST_GONE_MESSAGE}</FieldError>
      ) : (
        errors.root?.message && <FieldError>{errors.root.message}</FieldError>
      )}
      {uploadProgress !== null ? (
        <PostUploadProgress progress={uploadProgress} onCancel={handleCancelUpload} />
      ) : (
        canceled && (
          <p role="status" className="text-sm text-muted-foreground">
            {UPLOAD_CANCELED_MESSAGE}
          </p>
        )
      )}
      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />} disabled={pending}>
          {gone ? 'Close' : 'Cancel'}
        </DialogClose>
        {!gone && (
          <Button type="submit" disabled={!changed || pending}>
            {pending ? saveStatusText(update.status, 'Saving...') : 'Save'}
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
      <DialogContent
        initialFocus={() => document.getElementById('edit-post-title')}
        className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg"
      >
        <DialogHeader>
          <DialogTitle>Edit post</DialogTitle>
          <DialogDescription>Change the image, title or text.</DialogDescription>
        </DialogHeader>
        <EditPostForm post={post} update={update} onSaved={handleSaved} />
      </DialogContent>
    </Dialog>
  )
}
