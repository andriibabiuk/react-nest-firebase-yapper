import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { FieldError } from '@/components/ui/field'
import { apiErrorMessage } from '@/lib/api'
import { type DeletedPost, useDeletePost } from '../delete-post-mutation'
import type { Post } from '../post-query'

type DeletePostDialogProps = {
  post: Post
  open: boolean
  onOpenChange: (open: boolean) => void
  onDeleted?: (post: DeletedPost) => void
}

export function DeletePostDialog({ post, open, onOpenChange, onDeleted }: DeletePostDialogProps) {
  const deletePost = useDeletePost({ onDeleted })
  const pending = deletePost.isPending

  const handleOpenChange = (nextOpen: boolean) => {
    if (pending) return
    if (!nextOpen) deletePost.reset()
    onOpenChange(nextOpen)
  }

  const handleDelete = () => {
    deletePost.mutate(post, {
      onSuccess: () => {
        onOpenChange(false)
      },
    })
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this post?</AlertDialogTitle>
          <AlertDialogDescription>This can&apos;t be undone.</AlertDialogDescription>
        </AlertDialogHeader>
        {deletePost.isError && (
          <FieldError>{apiErrorMessage(deletePost.error, 'Could not delete this post. Please try again.')}</FieldError>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <Button variant="destructive" onClick={handleDelete} disabled={pending}>
            {pending ? 'Deleting...' : 'Delete'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
