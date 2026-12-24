import { SearchIcon } from 'lucide-react'
import { type ChangeEvent, type SubmitEvent, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { paths, searchPath } from '@/lib/paths'
import { SEARCH_QUERY_MAX_LENGTH, normalizeSearchQuery } from '../search-query'

const SHORTCUT_KEY = '/'
const SHORTCUT_CODE = 'Slash'
const SHORTCUT_IGNORED_SELECTOR = 'input, textarea, select, [role="dialog"], [role="alertdialog"], [role="menu"]'

function isShortcut(event: KeyboardEvent): boolean {
  const isShortcutKey = event.key === SHORTCUT_KEY || (event.code === SHORTCUT_CODE && !event.shiftKey)
  if (!isShortcutKey || event.defaultPrevented || event.isComposing) return false
  if (event.ctrlKey || event.metaKey || event.altKey) return false
  const { target } = event
  if (!(target instanceof HTMLElement)) return true
  return !target.isContentEditable && !target.closest(SHORTCUT_IGNORED_SELECTOR)
}

export function HeaderSearch() {
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const [value, setValue] = useState('')

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isShortcut(event)) return
      event.preventDefault()
      const input = inputRef.current
      if (input?.checkVisibility()) input.focus()
      else void navigate(paths.search)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [navigate])

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    setValue(event.target.value)
  }

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    const q = normalizeSearchQuery(value)
    if (!q) return
    setValue('')
    void navigate(searchPath(q))
  }

  return (
    <>
      <form role="search" className="relative hidden w-64 shrink-0 sm:block" onSubmit={handleSubmit}>
        <SearchIcon
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          ref={inputRef}
          type="search"
          aria-label="Search posts"
          aria-keyshortcuts={SHORTCUT_KEY}
          placeholder="Search posts"
          autoComplete="off"
          enterKeyHint="search"
          maxLength={SEARCH_QUERY_MAX_LENGTH}
          className="rounded-full pl-9"
          value={value}
          onChange={handleChange}
        />
      </form>
      <Link
        to={paths.search}
        aria-label="Search"
        className={buttonVariants({ variant: 'ghost', size: 'icon', className: 'sm:hidden' })}
      >
        <SearchIcon aria-hidden />
      </Link>
    </>
  )
}
