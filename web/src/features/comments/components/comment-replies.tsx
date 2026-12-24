import { LoadMore } from '@/components/list/load-more'
import { Button } from '@/components/ui/button'
import { FieldError } from '@/components/ui/field'
import type { PostRef } from '@/features/posts/post-cache'
import { apiErrorMessage } from '@/lib/api'
import { type Comment, useCommentReplies } from '../comments-query'
import { CommentItem, CommentItemSkeleton } from './comment-item'

const MAX_SKELETON_COUNT = 3

type CommentRepliesProps = {
  id: string
  comment: Comment
  post: PostRef
  onReply?: (reply: Comment) => void
  onPostGone?: (post: PostRef) => void
}

export function CommentReplies({ id, comment, post, onReply, onPostGone }: CommentRepliesProps) {
  const replies = useCommentReplies(comment.postId, comment.id)

  const handleRetry = () => void replies.refetch()

  if (!replies.data) {
    if (!replies.isError) {
      return (
        <div id={id} role="status" aria-label="Loading replies" className="flex flex-col gap-4">
          {Array.from({ length: Math.min(comment.repliesCount, MAX_SKELETON_COUNT) }, (_, index) => (
            <div key={index} className="cord-reply">
              <CommentItemSkeleton size="sm" />
            </div>
          ))}
        </div>
      )
    }
    return (
      <div id={id} className="flex flex-col items-start gap-3">
        <FieldError>{apiErrorMessage(replies.error, 'Could not load replies. Please try again.')}</FieldError>
        <Button variant="outline" size="sm" onClick={handleRetry} disabled={replies.isFetching}>
          {replies.isFetching ? 'Retrying...' : 'Try again'}
        </Button>
      </div>
    )
  }

  const items = replies.data.pages.flatMap((page) => page.items)

  return (
    <div id={id} className="flex flex-col gap-4">
      <ul aria-label="Replies" className="flex flex-col gap-4">
        {items.map((reply) => (
          <li key={reply.id} className="cord-reply">
            <CommentItem
              comment={reply}
              post={post}
              size="sm"
              onReply={
                onReply
                  ? () => {
                      onReply(reply)
                    }
                  : undefined
              }
              onPostGone={onPostGone}
            />
          </li>
        ))}
      </ul>
      <LoadMore
        query={replies}
        label="Load more replies"
        errorMessage="Could not load more replies. Please try again."
      />
    </div>
  )
}
