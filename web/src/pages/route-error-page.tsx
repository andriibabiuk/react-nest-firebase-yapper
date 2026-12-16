import { isRouteErrorResponse, Link, useRouteError } from 'react-router'
import { AppShell } from '@/components/layout/app-layout'
import { Button, buttonVariants } from '@/components/ui/button'
import { paths } from '@/lib/paths'

function describeError(error: unknown): string {
  if (isRouteErrorResponse(error)) {
    return `${String(error.status)} ${error.statusText}`
  }
  if (error instanceof Error) {
    return error.message
  }
  return String(error)
}

export function RouteErrorPage() {
  const error = useRouteError()

  return (
    <section className="flex flex-col items-center gap-4 py-16 text-center">
      <h1 className="font-heading text-2xl font-semibold">Something went wrong</h1>
      <p className="text-muted-foreground">An unexpected error occurred. Please try again.</p>
      {import.meta.env.DEV && (
        <pre className="max-w-full overflow-x-auto rounded-lg bg-muted px-3 py-2 text-left text-sm whitespace-pre-wrap text-destructive">
          {describeError(error)}
        </pre>
      )}
      <div className="flex gap-2">
        <Button
          onClick={() => {
            window.location.reload()
          }}
        >
          Try again
        </Button>
        <Link to={paths.home} reloadDocument className={buttonVariants({ variant: 'outline' })}>
          Back to home
        </Link>
      </div>
    </section>
  )
}

export function RootErrorPage() {
  return (
    <AppShell>
      <RouteErrorPage />
    </AppShell>
  )
}
