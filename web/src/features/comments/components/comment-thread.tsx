import { useId, useState } from 'react'
import { Button } from '@/components/ui/button'
import type { PostRef } from '@/features/posts/post-cache'
import type { Comment } from '../comments-query'
import { CommentItem } from './comment-item'
import { CommentReplies } from './comment-replies'

const viewRepliesLabel = (count: number) => (count === 1 ? 'View 1 reply' : `View ${String(count)} replies`)

type CommentThreadProps = {
  comment: Comment
  post: PostRef
  onPostGone?: (post: PostRef) => void
}

export function CommentThread({ comment, post, onPostGone }: CommentThreadProps) {
  const [open, setOpen] = useState(false)
  const repliesId = useId()
  const hasReplies = comment.repliesCount > 0
  const expanded = open && hasReplies

  const handleToggle = () => {
    setOpen((current) => !current)
  }

  return (
    <CommentItem comment={comment} post={post} onPostGone={onPostGone}>
      {hasReplies && (
        <Button
          variant="link"
          size="xs"
          aria-expanded={expanded}
          aria-controls={expanded ? repliesId : undefined}
          onClick={handleToggle}
          className="self-start px-0"
        >
          {expanded ? 'Hide replies' : viewRepliesLabel(comment.repliesCount)}
        </Button>
      )}
      {expanded && (
        <div className="mt-2">
          <CommentReplies id={repliesId} comment={comment} post={post} onPostGone={onPostGone} />
        </div>
      )}
    </CommentItem>
  )
}
