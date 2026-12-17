import { signOut, type User } from 'firebase/auth'
import { Link, useNavigate } from 'react-router'
import { Button, buttonVariants } from '@/components/ui/button'
import { useAuth } from '@/features/auth/auth-context'
import { type Me, useMe } from '@/features/me/me-query'
import { auth } from '@/lib/firebase'
import { paths } from '@/lib/paths'

function displayName(user: User, me: Me | undefined): string {
  const fullName = me ? `${me.firstName} ${me.lastName}`.trim() : ''
  return fullName || me?.email || user.email || 'Account'
}

function UserMenu({ user }: { user: User }) {
  const { data: me } = useMe()
  const navigate = useNavigate()

  const handleSignOut = async () => {
    await signOut(auth)
    await navigate(paths.signIn, { replace: true })
  }

  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="truncate text-sm font-medium" data-testid="current-user">
        {displayName(user, me)}
      </span>
      <Button variant="outline" size="sm" onClick={() => void handleSignOut()}>
        Sign out
      </Button>
    </div>
  )
}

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
