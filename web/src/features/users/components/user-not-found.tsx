import { Link } from 'react-router'
import { buttonVariants } from '@/components/ui/button'
import { paths } from '@/lib/paths'

export function UserNotFound() {
  return (
    <section className="flex flex-col items-center gap-4 py-16 text-center">
      <title>User not found · Yapper</title>
      <h1 className="font-heading text-2xl font-semibold">User not found</h1>
      <p className="text-muted-foreground">This account does not exist or is no longer available.</p>
      <Link to={paths.home} className={buttonVariants()}>
        Back to home
      </Link>
    </section>
  )
}
