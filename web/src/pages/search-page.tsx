import { useSearchParams } from 'react-router'
import { SearchForm } from '@/features/posts/components/search-form'
import { SearchResults } from '@/features/posts/components/search-results'
import { normalizeSearchQuery } from '@/features/posts/search-query'
import { useDocumentTitle } from '@/hooks/use-document-title'

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const q = normalizeSearchQuery(searchParams.get('q') ?? '')
  useDocumentTitle(q ? `Search: ${q}` : 'Search')

  const handleSearch = (next: string) => {
    if (next === q) return
    setSearchParams(next ? { q: next } : {})
  }

  return (
    <section className="flex flex-col gap-6">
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
