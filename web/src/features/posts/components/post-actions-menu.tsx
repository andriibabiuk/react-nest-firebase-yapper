import { EllipsisIcon, PencilIcon, Trash2Icon } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { DeletedPost } from '../delete-post-mutation'
import type { Post } from '../post-query'
import { DeletePostDialog } from './delete-post-dialog'
import { EditPostDialog } from './edit-post-dialog'

type PostDialog = 'edit' | 'delete'

type PostActionsMenuProps = {
  post: Post
  onDeleted?: (post: DeletedPost) => void
}

export function PostActionsMenu({ post, onDeleted }: PostActionsMenuProps) {
  const [dialog, setDialog] = useState<PostDialog | null>(null)

  const handleDialogOpenChange = (open: boolean) => {
    if (!open) setDialog(null)
  }

  const handleEdit = () => {
    setDialog('edit')
  }

  const handleDelete = () => {
    setDialog('delete')
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="ghost" size="icon-sm" aria-label="More" title="More" className="shrink-0" />}
        >
          <EllipsisIcon aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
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
      <EditPostDialog post={post} open={dialog === 'edit'} onOpenChange={handleDialogOpenChange} onGone={onDeleted} />
      <DeletePostDialog
        post={post}
        open={dialog === 'delete'}
        onOpenChange={handleDialogOpenChange}
        onDeleted={onDeleted}
      />
    </>
  )
}
