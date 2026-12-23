import { type ChangeEvent, type SubmitEvent, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { SEARCH_QUERY_MAX_LENGTH, normalizeSearchQuery } from '../search-query'

type SearchFormProps = {
  q: string
  onSearch: (q: string) => void
}

export function SearchForm({ q, onSearch }: SearchFormProps) {
  const [value, setValue] = useState(q)
  const [shownQ, setShownQ] = useState(q)

  if (q !== shownQ) {
    setShownQ(q)
    setValue(q)
  }

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    setValue(event.target.value)
  }

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    const next = normalizeSearchQuery(value)
    setValue(next)
    onSearch(next)
  }

  return (
    <form role="search" className="flex gap-2" onSubmit={handleSubmit}>
      <Input
        type="search"
        aria-label="Search posts"
        placeholder="Search posts"
        autoComplete="off"
        maxLength={SEARCH_QUERY_MAX_LENGTH}
        value={value}
        onChange={handleChange}
      />
      <Button type="submit">Search</Button>
    </form>
  )
}
