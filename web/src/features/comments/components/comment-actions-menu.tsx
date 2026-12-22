import { EllipsisIcon, Trash2Icon } from 'lucide-react'
import { useState } from 'react'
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
  onPostGone?: (post: PostRef) => void
}

export function CommentActionsMenu({ comment, post, onPostGone }: CommentActionsMenuProps) {
  const [dialog, setDialog] = useState<CommentDialog | null>(null)

  const handleDialogOpenChange = (open: boolean) => {
    if (!open) setDialog(null)
  }

  const handleDelete = () => {
    setDialog('delete')
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="ghost" size="icon-xs" aria-label="More" title="More" className="shrink-0" />}
        >
          <EllipsisIcon aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
          <DropdownMenuGroup>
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
