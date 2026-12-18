import { UserIcon } from 'lucide-react'
import type { ComponentProps } from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { useStorageUrl } from '@/features/storage/storage-url-query'

const firstLetter = (value: string) => Array.from(value.trim())[0] ?? ''

function initials(firstName: string, lastName: string): string {
  return `${firstLetter(firstName)}${firstLetter(lastName)}`.toLocaleUpperCase()
}

type UserAvatarProps = {
  photoPath: string | null
  providerPhotoUrl: string | null
  firstName: string
  lastName: string
  size?: ComponentProps<typeof Avatar>['size']
  className?: string
}

export function UserAvatar({ photoPath, providerPhotoUrl, firstName, lastName, size, className }: UserAvatarProps) {
  const uploaded = useStorageUrl(photoPath)
  const src = photoPath === null || uploaded.isError ? providerPhotoUrl : uploaded.data
  const letters = initials(firstName, lastName)

  return (
    <Avatar size={size} className={className} aria-hidden>
      {src && <AvatarImage key={src} src={src} alt="" referrerPolicy="no-referrer" />}
      <AvatarFallback>{letters || <UserIcon className="size-1/2" />}</AvatarFallback>
    </Avatar>
  )
}
