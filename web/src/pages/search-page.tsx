import { useSearchParams } from 'react-router'
import { SearchForm } from '@/features/posts/components/search-form'
import { SearchResults } from '@/features/posts/components/search-results'
import { normalizeSearchQuery } from '@/features/posts/search-query'

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const q = normalizeSearchQuery(searchParams.get('q') ?? '')

  const handleSearch = (next: string) => {
    if (next === q) return
    setSearchParams(next ? { q: next } : {})
  }

  return (
    <section className="flex flex-col gap-6">
      <title>{q ? `Search: ${q} · Yapper` : 'Search · Yapper'}</title>
      <h1 className="font-heading text-2xl font-semibold">Search</h1>
      <SearchForm q={q} onSearch={handleSearch} />
      {q ? (
        <SearchResults q={q} />
      ) : (
        <p className="text-sm text-muted-foreground">Search posts by words in the title or text.</p>
      )}
    </section>
  )
}
