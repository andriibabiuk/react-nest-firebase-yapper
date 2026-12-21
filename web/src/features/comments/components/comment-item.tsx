import { Link } from 'react-router'
import { UserAvatar } from '@/features/avatars/components/user-avatar'
import { PostTime } from '@/features/posts/components/post-time'
import { userFullName } from '@/features/users/user-display'
import { userPath } from '@/lib/paths'
import { cn } from '@/lib/utils'
import type { Comment } from '../comments-query'

const repliesLabel = (count: number) => (count === 1 ? '1 reply' : `${String(count)} replies`)

type CommentItemProps = {
  comment: Comment
}

export function CommentItem({ comment }: CommentItemProps) {
  const { author } = comment
  const authorPath = userPath(author.uid)

  return (
    <article className="flex gap-3">
      <Link to={authorPath} tabIndex={-1} aria-hidden className="shrink-0 self-start rounded-full">
        <UserAvatar
          photoPath={author.photoPath}
          providerPhotoUrl={author.providerPhotoUrl}
          firstName={author.firstName}
          lastName={author.lastName}
        />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <header className="flex min-w-0 flex-col">
          <Link to={authorPath} className="truncate text-sm leading-5 font-medium hover:underline">
            {userFullName(author)}
          </Link>
          <PostTime createdAt={comment.createdAt} updatedAt={comment.updatedAt} />
        </header>
        <p className="text-sm leading-6 whitespace-pre-wrap wrap-anywhere">{comment.text}</p>
        {comment.repliesCount > 0 && (
          <p className="text-xs leading-4 text-muted-foreground">{repliesLabel(comment.repliesCount)}</p>
        )}
      </div>
    </article>
  )
}

export function CommentItemSkeleton() {
  return (
    <div className="flex gap-3">
      <div className="size-8 shrink-0 animate-pulse rounded-full bg-muted" />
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
