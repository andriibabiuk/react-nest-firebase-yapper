import { useId, useState } from 'react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/auth-context'
import { needsEmailVerification } from '@/features/auth/email-verification'
import type { PostRef } from '@/features/posts/post-cache'
import type { Comment } from '../comments-query'
import { CommentItem } from './comment-item'
import { CommentReplies } from './comment-replies'
import { CommentReplyForm } from './comment-reply-form'

const viewRepliesLabel = (count: number) => (count === 1 ? 'View 1 reply' : `View ${String(count)} replies`)

type CommentThreadProps = {
  comment: Comment
  post: PostRef
  onPostGone?: (post: PostRef) => void
}

export function CommentThread({ comment, post, onPostGone }: CommentThreadProps) {
  const { user, emailVerified } = useAuth()
  const [open, setOpen] = useState(false)
  const [replyTarget, setReplyTarget] = useState<Comment | null>(null)
  const repliesId = useId()
  const hasReplies = comment.repliesCount > 0
  const expanded = open && hasReplies
  const canReply = user !== null && !needsEmailVerification(user, emailVerified)

  const handleToggle = () => {
    setOpen((current) => !current)
  }

  const handleReply = (target: Comment) => {
    setOpen(true)
    setReplyTarget(target)
  }

  const handleReplyToThread = () => {
    handleReply(comment)
  }

  const handleCloseReply = () => {
    setReplyTarget(null)
  }

  const toggle = hasReplies && (
    <Button
      variant="link"
      size="xs"
      aria-expanded={expanded}
      aria-controls={expanded ? repliesId : undefined}
      onClick={handleToggle}
      className="px-0"
    >
      {expanded ? 'Hide replies' : viewRepliesLabel(comment.repliesCount)}
    </Button>
  )

  return (
    <CommentItem
      comment={comment}
      post={post}
      onReply={canReply ? handleReplyToThread : undefined}
      onPostGone={onPostGone}
      actions={toggle}
      corded={expanded}
    >
      {expanded && (
        <div className="pt-4 pl-11">
          <CommentReplies
            id={repliesId}
            comment={comment}
            post={post}
            onReply={canReply ? handleReply : undefined}
            onPostGone={onPostGone}
          />
        </div>
      )}
      {canReply && replyTarget && (
        <div className="pt-4 pl-11">
          <CommentReplyForm
            key={replyTarget.id}
            thread={comment}
            target={replyTarget}
            post={post}
            onClose={handleCloseReply}
            onPostGone={onPostGone}
          />
        </div>
      )}
    </CommentItem>
  )
}
