import { useParams } from 'react-router'
import { UserNotFound } from '@/features/users/components/user-not-found'
import { UserProfile } from '@/features/users/components/user-profile'

export function UserPage() {
  const { id } = useParams()

  if (!id) return <UserNotFound />
  return <UserProfile key={id} userId={id} />
}
