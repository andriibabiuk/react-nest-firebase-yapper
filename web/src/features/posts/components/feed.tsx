import { uniquePosts, useFeed } from '../feed-query'
import { PostList } from './post-list'

export function Feed() {
  const query = useFeed()

  return (
    <section aria-labelledby="feed-title">
      <h2 id="feed-title" className="sr-only">
        Feed
      </h2>
      <PostList
        query={query}
        posts={query.data && uniquePosts(query.data.pages)}
        emptyMessage="No posts yet."
        loadMoreLabel="Load more posts"
      />
    </section>
  )
}
