import { Link } from 'react-router'
import { buttonVariants } from '@/components/ui/button'
import { useAuth } from '@/features/auth/auth-context'
import { UserMenu } from '@/features/me/components/user-menu'
import { paths } from '@/lib/paths'

export function AppHeader() {
  const { user, loading } = useAuth()

  return (
    <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-2xl items-center justify-between gap-4 px-4">
        <Link to={paths.home} className="font-heading text-xl font-bold tracking-tight">
          Yapper
        </Link>
        {!loading &&
          (user ? (
            <UserMenu user={user} />
          ) : (
            <Link to={paths.signIn} className={buttonVariants({ size: 'sm' })}>
              Sign in
            </Link>
          ))}
      </div>
    </header>
  )
}
