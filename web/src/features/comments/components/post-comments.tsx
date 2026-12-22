import { LoadMore } from '@/components/list/load-more'
import { Button } from '@/components/ui/button'
import { FieldError } from '@/components/ui/field'
import type { PostRef } from '@/features/posts/post-cache'
import type { Post } from '@/features/posts/post-query'
import { apiErrorMessage } from '@/lib/api'
import { usePostComments } from '../comments-query'
import { CommentComposer } from './comment-composer'
import { CommentItemSkeleton } from './comment-item'
import { CommentThread } from './comment-thread'

const SKELETON_COUNT = 3

type PostCommentsProps = {
  post: Post
  onPostGone?: (post: PostRef) => void
}

function PostCommentsSkeleton() {
  return (
    <div role="status" aria-label="Loading comments" className="flex flex-col gap-5">
      {Array.from({ length: SKELETON_COUNT }, (_, index) => (
        <CommentItemSkeleton key={index} />
      ))}
    </div>
  )
}

function PostCommentsContent({ post, onPostGone }: PostCommentsProps) {
  const comments = usePostComments(post.id)

  const handleRetry = () => void comments.refetch()

  if (!comments.data) {
    if (!comments.isError) return <PostCommentsSkeleton />
    return (
      <div className="flex flex-col items-start gap-3">
        <FieldError>{apiErrorMessage(comments.error, 'Could not load comments. Please try again.')}</FieldError>
        <Button variant="outline" size="sm" onClick={handleRetry} disabled={comments.isFetching}>
          {comments.isFetching ? 'Retrying...' : 'Try again'}
        </Button>
      </div>
    )
  }

  const items = comments.data.pages.flatMap((page) => page.items)

  if (items.length === 0) return <p className="text-sm text-muted-foreground">No comments yet.</p>

  return (
    <div className="flex flex-col gap-5">
      <ul className="flex flex-col gap-5">
        {items.map((comment) => (
          <li key={comment.id}>
            <CommentThread comment={comment} post={post} onPostGone={onPostGone} />
          </li>
        ))}
      </ul>
      <LoadMore query={comments} errorMessage="Could not load more comments. Please try again." />
    </div>
  )
}

export function PostComments({ post, onPostGone }: PostCommentsProps) {
  return (
    <section aria-labelledby="comments-title" className="flex flex-col gap-4 border-t pt-6">
      <h2 id="comments-title" className="flex items-baseline gap-2 font-heading text-lg font-semibold">
        Comments
        <span className="text-sm font-normal text-muted-foreground">{post.commentsCount}</span>
      </h2>
      <CommentComposer post={post} onPostGone={onPostGone} />
      <PostCommentsContent post={post} onPostGone={onPostGone} />
    </section>
  )
}
