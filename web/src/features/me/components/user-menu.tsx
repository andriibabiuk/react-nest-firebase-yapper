import type { User } from 'firebase/auth'
import { ChevronDownIcon, LogOutIcon, SettingsIcon, UserIcon } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuLinkItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAuth } from '@/features/auth/auth-context'
import { UserAvatar } from '@/features/avatars/components/user-avatar'
import { paths, userPath } from '@/lib/paths'
import { type Me, useMe } from '../me-query'

function displayName(user: User, me: Me | undefined): string {
  const fullName = me ? `${me.firstName} ${me.lastName}`.trim() : ''
  return fullName || me?.email || user.email || 'Account'
}

type UserMenuProps = {
  user: User
}

export function UserMenu({ user }: UserMenuProps) {
  const { data: me } = useMe()
  const { endSession } = useAuth()
  const navigate = useNavigate()
  const name = displayName(user, me)
  const email = me?.email ?? user.email

  const handleSignOut = async () => {
    await endSession('signed-out')
    await navigate(paths.signIn, { replace: true })
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="sm" className="max-w-56 min-w-0 shrink pl-1" />}>
        <UserAvatar
          photoPath={me?.photoPath ?? null}
          providerPhotoUrl={me?.providerPhotoUrl ?? null}
          firstName={me?.firstName ?? ''}
          lastName={me?.lastName ?? ''}
          size="sm"
        />
        <span className="truncate font-bold" data-testid="current-user">
          {name}
        </span>
        <ChevronDownIcon aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex flex-col gap-0.5">
            <span className="truncate text-sm text-foreground">{name}</span>
            {email && email !== name && <span className="truncate font-normal">{email}</span>}
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLinkItem closeOnClick render={<Link to={userPath(user.uid)} />}>
            <UserIcon aria-hidden />
            Your profile
          </DropdownMenuLinkItem>
          <DropdownMenuLinkItem closeOnClick render={<Link to={paths.settings} />}>
            <SettingsIcon aria-hidden />
            Settings
          </DropdownMenuLinkItem>
          <DropdownMenuItem onClick={() => void handleSignOut()}>
            <LogOutIcon aria-hidden />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
