import { Button } from '@/components/ui/button'
import { FieldError } from '@/components/ui/field'
import { isUserNotFoundError } from '@/features/users/user-query'
import { apiErrorMessage } from '@/lib/api'
import { useUserPosts } from '../user-posts-query'
import { PostCard, PostCardSkeleton } from './post-card'

const SKELETON_COUNT = 3

type UserPostsProps = {
  userId: string
  isOwnProfile: boolean
}

function UserPostsSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      {Array.from({ length: SKELETON_COUNT }, (_, index) => (
        <PostCardSkeleton key={index} />
      ))}
    </div>
  )
}

function UserPostsContent({ userId, isOwnProfile }: UserPostsProps) {
  const posts = useUserPosts(userId)

  const handleRetry = () => void posts.refetch()
  const handleLoadMore = () => void posts.fetchNextPage()

  if (!posts.data) {
    if (!posts.isError || isUserNotFoundError(posts.error)) return <UserPostsSkeleton />
    return (
      <div className="flex flex-col items-start gap-3">
        <FieldError>{apiErrorMessage(posts.error, 'Could not load posts. Please try again.')}</FieldError>
        <Button variant="outline" size="sm" onClick={handleRetry} disabled={posts.isFetching}>
          {posts.isFetching ? 'Retrying...' : 'Try again'}
        </Button>
      </div>
    )
  }

  const items = posts.data.pages.flatMap((page) => page.items)

  if (items.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        {isOwnProfile ? 'You have not posted anything yet.' : 'No posts yet.'}
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-4">
        {items.map((post) => (
          <li key={post.id}>
            <PostCard post={post} titleAs="h3" linkTitle />
          </li>
        ))}
      </ul>
      {posts.hasNextPage && (
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" onClick={handleLoadMore} disabled={posts.isFetchingNextPage}>
            {posts.isFetchingNextPage ? 'Loading...' : posts.isFetchNextPageError ? 'Try again' : 'Load more'}
          </Button>
          {posts.isFetchNextPageError && !posts.isFetchingNextPage && (
            <FieldError>{apiErrorMessage(posts.error, 'Could not load more posts. Please try again.')}</FieldError>
          )}
        </div>
      )}
    </div>
  )
}

export function UserPosts(props: UserPostsProps) {
  return (
    <section id="posts" aria-labelledby="posts-title" className="flex flex-col gap-4 border-t pt-6">
      <h2 id="posts-title" className="font-heading text-lg font-semibold">
        Posts
      </h2>
      <UserPostsContent {...props} />
    </section>
  )
}
