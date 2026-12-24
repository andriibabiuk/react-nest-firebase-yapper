import { type ReactNode, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/auth-context'
import { UserAvatar } from '@/features/avatars/components/user-avatar'
import { PostTime } from '@/features/posts/components/post-time'
import type { PostRef } from '@/features/posts/post-cache'
import { userFullName } from '@/features/users/user-display'
import { userPath } from '@/lib/paths'
import { cn } from '@/lib/utils'
import type { Comment } from '../comments-query'
import { CommentActionsMenu } from './comment-actions-menu'
import { CommentEditor } from './comment-editor'

type CommentItemSize = 'default' | 'sm'

type CommentItemProps = {
  comment: Comment
  post: PostRef
  size?: CommentItemSize
  onReply?: () => void
  onPostGone?: (post: PostRef) => void
  actions?: ReactNode
  corded?: boolean
  children?: ReactNode
}

export function CommentItem({
  comment,
  post,
  size = 'default',
  onReply,
  onPostGone,
  actions,
  corded = false,
  children,
}: CommentItemProps) {
  const { user } = useAuth()
  const { author } = comment
  const authorPath = userPath(author.uid)
  const isAuthor = user?.uid === author.uid
  const [editing, setEditing] = useState(false)

  const handleEdit = () => {
    setEditing(true)
  }

  const handleCloseEditor = () => {
    setEditing(false)
  }

  return (
    <article>
      <div className="flex gap-3">
        <div className="flex shrink-0 flex-col items-center gap-1">
          <Link to={authorPath} tabIndex={-1} aria-hidden className="rounded-full">
            <UserAvatar
              photoPath={author.photoPath}
              providerPhotoUrl={author.providerPhotoUrl}
              firstName={author.firstName}
              lastName={author.lastName}
              size={size}
            />
          </Link>
          {corded && <span aria-hidden className="cord flex-1" />}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <header className="flex min-w-0 items-start gap-2">
            <div className="flex min-w-0 flex-1 flex-col">
              <Link to={authorPath} className="truncate text-sm leading-5 font-bold hover:underline">
                {userFullName(author)}
              </Link>
              <PostTime createdAt={comment.createdAt} updatedAt={comment.updatedAt} />
            </div>
            {isAuthor && (
              <CommentActionsMenu comment={comment} post={post} onEdit={handleEdit} onPostGone={onPostGone} />
            )}
          </header>
          {editing && isAuthor ? (
            <CommentEditor comment={comment} post={post} onClose={handleCloseEditor} onPostGone={onPostGone} />
          ) : (
            <p className="text-sm leading-6 whitespace-pre-wrap wrap-anywhere">{comment.text}</p>
          )}
          <div className="flex flex-wrap items-center gap-3 empty:hidden">
            {onReply && (
              <Button
                variant="link"
                size="xs"
                aria-label={`Reply to ${userFullName(author)}`}
                onClick={onReply}
                className="px-0"
              >
                Reply
              </Button>
            )}
            {actions}
          </div>
        </div>
      </div>
      {children}
    </article>
  )
}

type CommentItemSkeletonProps = {
  size?: CommentItemSize
}

export function CommentItemSkeleton({ size = 'default' }: CommentItemSkeletonProps) {
  return (
    <div className="flex gap-3">
      <div className={cn('shrink-0 animate-pulse rounded-full bg-muted', size === 'sm' ? 'size-6' : 'size-8')} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-col">
          <div className="flex h-5 items-center">
            <div className="h-3.5 w-28 animate-pulse rounded bg-muted" />
          </div>
          <div className="flex h-4 items-center">
            <div className="h-3 w-16 animate-pulse rounded bg-muted" />
          </div>
        </div>
        <div className="flex flex-col">
          {['w-full', 'w-2/3'].map((width, index) => (
            <div key={index} className="flex h-6 items-center">
              <div className={cn('h-3.5 animate-pulse rounded bg-muted', width)} />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
