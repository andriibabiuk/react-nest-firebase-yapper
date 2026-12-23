import { useEffect } from 'react'
import { uniquePosts } from '../feed-query'
import { usePostSearch } from '../search-query'
import { PostList } from './post-list'

const MAX_EXTRA_PAGES = 5

type SearchResultsProps = {
  q: string
}

export function SearchResults({ q }: SearchResultsProps) {
  const query = usePostSearch(q)
  const { data, fetchNextPage, hasNextPage, isError, isFetching } = query
  const posts = data && uniquePosts(data.pages)
  const pageCount = data?.pages.length ?? 0
  const isEmpty = posts?.length === 0
  const isSearchingOlder = isEmpty && hasNextPage && !isError && pageCount <= MAX_EXTRA_PAGES

  useEffect(() => {
    if (isSearchingOlder && !isFetching) void fetchNextPage({ cancelRefetch: false })
  }, [isSearchingOlder, isFetching, fetchNextPage])

  return (
    <section aria-labelledby="search-results-title">
      <h2 id="search-results-title" className="sr-only">
        Results
      </h2>
      <PostList
        query={query}
        posts={isSearchingOlder ? undefined : posts}
        emptyMessage={`No posts match "${q}".`}
        loadMoreLabel={isEmpty ? 'Search older posts' : 'Load more results'}
      />
    </section>
  )
}
