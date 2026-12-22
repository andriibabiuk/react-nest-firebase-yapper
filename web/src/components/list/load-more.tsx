import { Button } from '@/components/ui/button'
import { FieldError } from '@/components/ui/field'
import { apiErrorMessage } from '@/lib/api'

type LoadMoreQuery = {
  hasNextPage: boolean
  isFetchingNextPage: boolean
  isFetchNextPageError: boolean
  error: unknown
  fetchNextPage: () => Promise<unknown>
}

type LoadMoreProps = {
  query: LoadMoreQuery
  errorMessage: string
  label?: string
}

export function LoadMore({ query, errorMessage, label = 'Load more' }: LoadMoreProps) {
  const handleLoadMore = () => void query.fetchNextPage()

  if (!query.hasNextPage) return null
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="outline" onClick={handleLoadMore} disabled={query.isFetchingNextPage}>
        {query.isFetchingNextPage ? 'Loading...' : query.isFetchNextPageError ? 'Try again' : label}
      </Button>
      {query.isFetchNextPageError && !query.isFetchingNextPage && (
        <FieldError>{apiErrorMessage(query.error, errorMessage)}</FieldError>
      )}
    </div>
  )
}
