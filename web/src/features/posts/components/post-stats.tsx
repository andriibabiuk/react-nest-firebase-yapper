import { MessageCircleIcon, ThumbsDownIcon, ThumbsUpIcon } from 'lucide-react'
import { useId } from 'react'
import { Button } from '@/components/ui/button'
import { FieldError } from '@/components/ui/field'
import { useAuth } from '@/features/auth/auth-context'
import { needsEmailVerification } from '@/features/auth/email-verification'
import { cn } from '@/lib/utils'
import type { Post, ReactionType } from '../post-query'
import { usePostReaction } from '../post-reaction-mutation'

const countFormat = new Intl.NumberFormat(undefined, { notation: 'compact' })

const REACTIONS = [
  { type: 'like', action: 'Like', countKey: 'likesCount', singular: 'like', plural: 'likes', Icon: ThumbsUpIcon },
  {
    type: 'dislike',
    action: 'Dislike',
    countKey: 'dislikesCount',
    singular: 'dislike',
    plural: 'dislikes',
    Icon: ThumbsDownIcon,
  },
] as const

function countLabel(count: number, singular: string, plural: string): string {
  return `${String(count)} ${count === 1 ? singular : plural}`
}

type PostStatsProps = {
  post: Post
}

export function PostStats({ post }: PostStatsProps) {
  const { user, emailVerified } = useAuth()
  const reaction = usePostReaction(post)
  const hintId = useId()
  const canReact = user !== null && !needsEmailVerification(user, emailVerified)
  const commentsLabel = countLabel(post.commentsCount, 'comment', 'comments')

  const handleReact = (type: ReactionType) => {
    reaction.mutate(post.myReaction === type ? null : type)
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="-ml-2 flex h-7 items-center gap-1 text-sm text-muted-foreground">
        {REACTIONS.map(({ type, action, countKey, singular, plural, Icon }) => {
          const count = post[countKey]
          const label = countLabel(count, singular, plural)
          const active = post.myReaction === type
          return (
            <Button
              key={type}
              variant="ghost"
              size="sm"
              aria-pressed={active}
              aria-label={`${action}, ${label}`}
              aria-describedby={canReact ? undefined : hintId}
              title={label}
              disabled={!canReact || reaction.isPending}
              onClick={() => {
                handleReact(type)
              }}
              className="gap-1.5 px-2 text-sm text-muted-foreground aria-pressed:bg-primary/10 aria-pressed:text-primary aria-pressed:hover:bg-primary/15 aria-pressed:hover:text-primary"
            >
              <Icon aria-hidden className={cn('size-4', active && 'fill-current')} />
              <span aria-hidden className="tabular-nums">
                {countFormat.format(count)}
              </span>
            </Button>
          )
        })}
        <p title={commentsLabel} className="ml-2 flex items-center gap-1.5">
          <MessageCircleIcon aria-hidden className="size-4" />
          <span aria-hidden className="tabular-nums">
            {countFormat.format(post.commentsCount)}
          </span>
          <span className="sr-only">{commentsLabel}</span>
        </p>
      </div>
      {!canReact && (
        <p id={hintId} className="text-xs text-muted-foreground">
          Verify your email to like or dislike posts.
        </p>
      )}
      {reaction.isError && <FieldError className="text-xs">Could not save your reaction.</FieldError>}
    </div>
  )
}
