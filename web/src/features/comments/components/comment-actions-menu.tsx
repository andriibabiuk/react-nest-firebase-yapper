import { EllipsisIcon, PencilIcon, Trash2Icon } from 'lucide-react'
import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { PostRef } from '@/features/posts/post-cache'
import type { Comment } from '../comments-query'
import { DeleteCommentDialog } from './delete-comment-dialog'

type CommentDialog = 'delete'

type CommentActionsMenuProps = {
  comment: Comment
  post: PostRef
  onEdit: () => void
  onPostGone?: (post: PostRef) => void
}

export function CommentActionsMenu({ comment, post, onEdit, onPostGone }: CommentActionsMenuProps) {
  const [dialog, setDialog] = useState<CommentDialog | null>(null)
  const editChosenRef = useRef(false)

  const handleDialogOpenChange = (open: boolean) => {
    if (!open) setDialog(null)
  }

  const handleMenuOpenChange = (open: boolean) => {
    if (open) editChosenRef.current = false
  }

  const handleFinalFocus = () => !editChosenRef.current

  const handleEdit = () => {
    editChosenRef.current = true
    onEdit()
  }

  const handleDelete = () => {
    setDialog('delete')
  }

  return (
    <>
      <DropdownMenu onOpenChange={handleMenuOpenChange}>
        <DropdownMenuTrigger
          render={<Button variant="ghost" size="icon-xs" aria-label="More" title="More" className="shrink-0" />}
        >
          <EllipsisIcon aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40" finalFocus={handleFinalFocus}>
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={handleEdit}>
              <PencilIcon aria-hidden />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onClick={handleDelete}>
              <Trash2Icon aria-hidden />
              Delete
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <DeleteCommentDialog
        comment={comment}
        post={post}
        open={dialog === 'delete'}
        onOpenChange={handleDialogOpenChange}
        onPostGone={onPostGone}
      />
    </>
  )
}
