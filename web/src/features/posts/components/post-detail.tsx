import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { PostComments } from '@/features/comments/components/post-comments'
import { FieldError } from '@/components/ui/field'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { apiErrorMessage } from '@/lib/api'
import { userPath } from '@/lib/paths'
import type { DeletedPost } from '../delete-post-mutation'
import { isPostNotFoundError, usePost } from '../post-query'
import { PostBackButton } from './post-back-button'
import { PostCard, PostCardSkeleton } from './post-card'
import { PostNotFound } from './post-not-found'

type PostDetailProps = {
  postId: string
}

export function PostDetail({ postId }: PostDetailProps) {
  const post = usePost(postId)
  const notFound = post.isError && isPostNotFoundError(post.error)

  useDocumentTitle(post.data ? post.data.title : notFound ? 'Post not found' : null)

  const navigate = useNavigate()

  const handleRetry = () => void post.refetch()
  const handleDeleted = ({ author }: DeletedPost) => void navigate(userPath(author.uid), { replace: true })

  return (
    <div className="flex flex-col gap-4">
      <PostBackButton authorId={post.data?.author.uid ?? null} />
      {notFound ? (
        <PostNotFound />
      ) : post.data ? (
        <>
          <PostCard post={post.data} titleAs="h1" onDeleted={handleDeleted} />
          <PostComments postId={postId} commentsCount={post.data.commentsCount} />
        </>
      ) : post.isError ? (
        <div className="flex flex-col items-start gap-3 py-6">
          <FieldError>{apiErrorMessage(post.error, 'Could not load this post. Please try again.')}</FieldError>
          <Button variant="outline" size="sm" onClick={handleRetry} disabled={post.isFetching}>
            {post.isFetching ? 'Retrying...' : 'Try again'}
          </Button>
        </div>
      ) : (
        <PostCardSkeleton />
      )}
    </div>
  )
}
