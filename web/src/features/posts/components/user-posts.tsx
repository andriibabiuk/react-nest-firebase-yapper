import { isUserNotFoundError } from '@/features/users/user-query'
import { useUserPosts } from '../user-posts-query'
import { PostList, PostListSkeleton } from './post-list'

type UserPostsProps = {
  userId: string
  isOwnProfile: boolean
}

function UserPostsContent({ userId, isOwnProfile }: UserPostsProps) {
  const query = useUserPosts(userId)

  if (!query.data && isUserNotFoundError(query.error)) return <PostListSkeleton />

  return (
    <PostList
      query={query}
      posts={query.data?.pages.flatMap((page) => page.items)}
      emptyMessage={isOwnProfile ? 'You have not posted anything yet.' : 'No posts yet.'}
    />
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
