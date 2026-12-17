import { Link } from 'react-router'
import { buttonVariants } from '@/components/ui/button'
import { UserAvatar } from '@/features/avatars/components/user-avatar'
import { paths } from '@/lib/paths'
import { joinedLabel, userFullName } from '../user-display'
import type { PublicUser } from '../user-query'

const AVATAR_CLASS_NAME = 'size-20 *:data-[slot=avatar-fallback]:text-2xl'

type UserProfileHeaderProps = {
  user: PublicUser
  isOwnProfile: boolean
}

export function UserProfileHeader({ user, isOwnProfile }: UserProfileHeaderProps) {
  const joined = joinedLabel(user.createdAt)

  return (
    <header className="flex flex-wrap items-center gap-4">
      <UserAvatar
        photoPath={user.photoPath}
        providerPhotoUrl={user.providerPhotoUrl}
        firstName={user.firstName}
        lastName={user.lastName}
        className={AVATAR_CLASS_NAME}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h1 className="truncate font-heading text-2xl leading-8 font-semibold">{userFullName(user)}</h1>
        <p className="h-5 text-sm text-muted-foreground">{joined}</p>
      </div>
      {isOwnProfile && (
        <Link to={paths.settings} className={buttonVariants({ variant: 'outline', size: 'sm' })}>
          Edit profile
        </Link>
      )}
    </header>
  )
}

export function UserProfileHeaderSkeleton() {
  return (
    <div role="status" aria-label="Loading profile" className="flex flex-wrap items-center gap-4">
      <div className="size-20 shrink-0 animate-pulse rounded-full bg-muted" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="h-8 w-48 max-w-full animate-pulse rounded-md bg-muted" />
        <div className="h-5 w-32 animate-pulse rounded-md bg-muted" />
      </div>
    </div>
  )
}
