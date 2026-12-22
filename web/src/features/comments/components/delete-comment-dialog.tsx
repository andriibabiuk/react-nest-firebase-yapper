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
import type { PostRef } from '@/features/posts/post-cache'
import type { Comment } from '../comments-query'
import { deleteCommentErrorMessage, useDeleteComment } from '../delete-comment-mutation'

const repliesNote = (count: number) =>
  count === 1 ? 'This will also delete 1 reply.' : `This will also delete ${String(count)} replies.`

type DeleteCommentDialogProps = {
  comment: Comment
  post: PostRef
  open: boolean
  onOpenChange: (open: boolean) => void
  onPostGone?: (post: PostRef) => void
}

export function DeleteCommentDialog({ comment, post, open, onOpenChange, onPostGone }: DeleteCommentDialogProps) {
  const deleteComment = useDeleteComment({ post, onPostGone })
  const pending = deleteComment.isPending

  const handleOpenChange = (nextOpen: boolean) => {
    if (pending) return
    if (!nextOpen) deleteComment.reset()
    onOpenChange(nextOpen)
  }

  const handleDelete = () => {
    deleteComment.mutate(comment, {
      onSuccess: () => {
        onOpenChange(false)
      },
    })
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this comment?</AlertDialogTitle>
          <AlertDialogDescription>
            {comment.repliesCount > 0 && `${repliesNote(comment.repliesCount)} `}This can&apos;t be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {deleteComment.isError && <FieldError>{deleteCommentErrorMessage(deleteComment.error)}</FieldError>}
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
