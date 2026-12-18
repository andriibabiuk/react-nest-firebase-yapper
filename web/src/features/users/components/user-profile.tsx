import { Button } from '@/components/ui/button'
import { FieldError } from '@/components/ui/field'
import { useAuth } from '@/features/auth/auth-context'
import { UserPosts } from '@/features/posts/components/user-posts'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { apiErrorMessage } from '@/lib/api'
import { userFullName } from '../user-display'
import { isUserNotFoundError, useUser } from '../user-query'
import { UserNotFound } from './user-not-found'
import { UserProfileHeader, UserProfileHeaderSkeleton } from './user-profile-header'

type UserProfileProps = {
  userId: string
}

export function UserProfile({ userId }: UserProfileProps) {
  const { user: currentUser } = useAuth()
  const user = useUser(userId)
  const notFound = user.isError && isUserNotFoundError(user.error)
  const isOwnProfile = currentUser?.uid === userId

  useDocumentTitle(user.data ? userFullName(user.data) : notFound ? 'User not found' : null)

  const handleRetry = () => {
    void user.refetch()
  }

  if (notFound) return <UserNotFound />

  return (
    <div className="flex flex-col gap-6">
      {user.data ? (
        <UserProfileHeader user={user.data} isOwnProfile={isOwnProfile} />
      ) : user.isError ? (
        <div className="flex min-h-20 flex-col items-start justify-center gap-3">
          <FieldError>{apiErrorMessage(user.error, 'Could not load this profile. Please try again.')}</FieldError>
          <Button variant="outline" size="sm" onClick={handleRetry} disabled={user.isFetching}>
            {user.isFetching ? 'Retrying...' : 'Try again'}
          </Button>
        </div>
      ) : (
        <UserProfileHeaderSkeleton />
      )}
      {!user.isError && <UserPosts userId={userId} isOwnProfile={isOwnProfile} />}
    </div>
  )
}
