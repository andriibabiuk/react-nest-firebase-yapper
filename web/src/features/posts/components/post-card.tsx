import { MessageCircleIcon, ThumbsDownIcon, ThumbsUpIcon } from 'lucide-react'
import { Link } from 'react-router'
import { useAuth } from '@/features/auth/auth-context'
import { UserAvatar } from '@/features/avatars/components/user-avatar'
import { userFullName } from '@/features/users/user-display'
import { useNow } from '@/hooks/use-now'
import { postPath, userPath } from '@/lib/paths'
import { fullDateLabel, relativeTimeLabel } from '@/lib/relative-time'
import { cn } from '@/lib/utils'
import type { DeletedPost } from '../delete-post-mutation'
import type { Post } from '../post-query'
import { PostActionsMenu } from './post-actions-menu'
import { PostImage } from './post-image'

const CARD_CLASS_NAME = 'flex flex-col gap-4 rounded-xl bg-card p-4 text-card-foreground ring-1 ring-foreground/10'

const countFormat = new Intl.NumberFormat(undefined, { notation: 'compact' })

const STATS = [
  { key: 'likesCount', singular: 'like', plural: 'likes', Icon: ThumbsUpIcon },
  { key: 'dislikesCount', singular: 'dislike', plural: 'dislikes', Icon: ThumbsDownIcon },
  { key: 'commentsCount', singular: 'comment', plural: 'comments', Icon: MessageCircleIcon },
] as const

type PostTimeProps = {
  createdAt: string
  updatedAt: string
}

function PostTime({ createdAt, updatedAt }: PostTimeProps) {
  const now = useNow()
  const relative = relativeTimeLabel(createdAt, now)
  const editedAt = updatedAt !== createdAt ? fullDateLabel(updatedAt) : null

  return (
    <p className="h-4 text-xs leading-4 text-muted-foreground">
      {relative && (
        <time dateTime={createdAt} title={fullDateLabel(createdAt) ?? undefined}>
          {relative}
        </time>
      )}
      {editedAt && (
        <>
          <span aria-hidden> · </span>
          <span title={`Edited ${editedAt}`}>edited</span>
        </>
      )}
    </p>
  )
}

function PostStats({ post }: { post: Post }) {
  return (
    <ul aria-label="Post stats" className="flex h-5 items-center gap-5 text-sm text-muted-foreground">
      {STATS.map(({ key, singular, plural, Icon }) => {
        const count = post[key]
        const label = `${String(count)} ${count === 1 ? singular : plural}`
        return (
          <li key={key} title={label} className="flex items-center gap-1.5">
            <Icon aria-hidden className="size-4" />
            <span aria-hidden>{countFormat.format(count)}</span>
            <span className="sr-only">{label}</span>
          </li>
        )
      })}
    </ul>
  )
}

type PostCardProps = {
  post: Post
  titleAs?: 'h1' | 'h2' | 'h3'
  linkTitle?: boolean
  onDeleted?: (post: DeletedPost) => void
}

export function PostCard({ post, titleAs: Title = 'h2', linkTitle = false, onDeleted }: PostCardProps) {
  const { user } = useAuth()
  const { author } = post
  const authorPath = userPath(author.uid)
  const isAuthor = user?.uid === author.uid

  return (
    <article className={CARD_CLASS_NAME}>
      <header className="flex items-center gap-3">
        <Link to={authorPath} tabIndex={-1} aria-hidden className="shrink-0 rounded-full">
          <UserAvatar
            photoPath={author.photoPath}
            providerPhotoUrl={author.providerPhotoUrl}
            firstName={author.firstName}
            lastName={author.lastName}
            size="lg"
          />
        </Link>
        <div className="flex min-w-0 flex-1 flex-col">
          <Link to={authorPath} className="truncate text-sm leading-5 font-medium hover:underline">
            {userFullName(author)}
          </Link>
          <PostTime createdAt={post.createdAt} updatedAt={post.updatedAt} />
        </div>
        {isAuthor && <PostActionsMenu post={post} onDeleted={onDeleted} />}
      </header>
      <Title className="font-heading text-lg leading-7 font-semibold wrap-anywhere">
        {linkTitle ? (
          <Link to={postPath(post.id)} className="hover:underline">
            {post.title}
          </Link>
        ) : (
          post.title
        )}
      </Title>
      <p className="text-sm leading-6 whitespace-pre-wrap wrap-anywhere">{post.text}</p>
      {post.imagePath && <PostImage path={post.imagePath} alt="Post image" />}
      <PostStats post={post} />
    </article>
  )
}

export function PostCardSkeleton() {
  return (
    <div role="status" aria-label="Loading post" className={CARD_CLASS_NAME}>
      <div className="flex items-center gap-3">
        <div className="size-10 shrink-0 animate-pulse rounded-full bg-muted" />
        <div className="flex min-w-0 flex-col">
          <div className="flex h-5 items-center">
            <div className="h-3.5 w-32 animate-pulse rounded bg-muted" />
          </div>
          <div className="flex h-4 items-center">
            <div className="h-3 w-20 animate-pulse rounded bg-muted" />
          </div>
        </div>
      </div>
      <div className="flex h-7 items-center">
        <div className="h-5 w-2/3 animate-pulse rounded bg-muted" />
      </div>
      <div className="flex flex-col">
        {['w-full', 'w-full', 'w-1/2'].map((width, index) => (
          <div key={index} className="flex h-6 items-center">
            <div className={cn('h-3.5 animate-pulse rounded bg-muted', width)} />
          </div>
        ))}
      </div>
      <div className="flex h-5 items-center gap-5">
        {[0, 1, 2].map((index) => (
          <div key={index} className="h-4 w-10 animate-pulse rounded bg-muted" />
        ))}
      </div>
    </div>
  )
}
