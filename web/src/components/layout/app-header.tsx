import { Link } from 'react-router'
import { paths } from '@/lib/paths'

export function AppHeader() {
  return (
    <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-2xl items-center px-4">
        <Link to={paths.home} className="font-heading text-xl font-bold tracking-tight">
          Yapper
        </Link>
      </div>
    </header>
  )
}
