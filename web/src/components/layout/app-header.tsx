import { Link, useMatch } from 'react-router'
import { buttonVariants } from '@/components/ui/button'
import { useAuth } from '@/features/auth/auth-context'
import { UserMenu } from '@/features/me/components/user-menu'
import { HeaderSearch } from '@/features/posts/components/header-search'
import { paths } from '@/lib/paths'

export function AppHeader() {
  const { user, loading } = useAuth()
  const isSearchPage = useMatch(paths.search) !== null

  return (
    <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-2xl items-center gap-4 px-4">
        <Link to={paths.home} className="shrink-0 font-heading text-xl font-bold tracking-tight">
          Yapper
        </Link>
        {!loading && user && !isSearchPage && <HeaderSearch />}
        {!loading && (
          <div className="ml-auto flex min-w-0">
            {user ? (
              <UserMenu user={user} />
            ) : (
              <Link to={paths.signIn} className={buttonVariants({ size: 'sm' })}>
                Sign in
              </Link>
            )}
          </div>
        )}
      </div>
    </header>
  )
}
