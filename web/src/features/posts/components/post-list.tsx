import type { UseInfiniteQueryResult } from '@tanstack/react-query'
import { LoadMore } from '@/components/list/load-more'
import { Button } from '@/components/ui/button'
import { FieldError } from '@/components/ui/field'
import { apiErrorMessage } from '@/lib/api'
import type { Post } from '../post-query'
import { PostCard, PostCardSkeleton } from './post-card'

const SKELETON_COUNT = 3

type PostListQuery = Pick<
  UseInfiniteQueryResult,
  | 'error'
  | 'fetchNextPage'
  | 'hasNextPage'
  | 'isError'
  | 'isFetching'
  | 'isFetchingNextPage'
  | 'isFetchNextPageError'
  | 'refetch'
>

type PostListProps = {
  query: PostListQuery
  posts: Post[] | undefined
  emptyMessage: string
  loadMoreLabel?: string
}

export function PostListSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      {Array.from({ length: SKELETON_COUNT }, (_, index) => (
        <PostCardSkeleton key={index} />
      ))}
    </div>
  )
}

export function PostList({ query, posts, emptyMessage, loadMoreLabel }: PostListProps) {
  const handleRetry = () => void query.refetch()

  if (!posts) {
    if (!query.isError) return <PostListSkeleton />
    return (
      <div className="flex flex-col items-start gap-3">
        <FieldError>{apiErrorMessage(query.error, 'Could not load posts. Please try again.')}</FieldError>
        <Button variant="outline" size="sm" onClick={handleRetry} disabled={query.isFetching}>
          {query.isFetching ? 'Retrying...' : 'Try again'}
        </Button>
      </div>
    )
  }

  if (posts.length === 0 && !query.hasNextPage) {
    return <p className="text-sm wrap-anywhere text-muted-foreground">{emptyMessage}</p>
  }

  return (
    <div className="flex flex-col gap-4">
      {posts.length > 0 && (
        <ul className="flex flex-col gap-4">
          {posts.map((post) => (
            <li key={post.id}>
              <PostCard post={post} titleAs="h3" linkTitle />
            </li>
          ))}
        </ul>
      )}
      <LoadMore query={query} errorMessage="Could not load more posts. Please try again." label={loadMoreLabel} />
    </div>
  )
}
