import { Link } from 'react-router'
import { buttonVariants } from '@/components/ui/button'
import { paths } from '@/lib/paths'

export function NotFoundPage() {
  return (
    <section className="flex flex-col items-center gap-4 py-16 text-center">
      <title>Page not found · Yapper</title>
      <p className="text-sm font-medium text-muted-foreground">404</p>
      <h1 className="font-heading text-2xl font-semibold">Page not found</h1>
      <p className="text-muted-foreground">The page you are looking for does not exist.</p>
      <Link to={paths.home} className={buttonVariants()}>
        Back to home
      </Link>
    </section>
  )
}
