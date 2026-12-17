import { ApiStatus } from '@/features/health/components/api-status'

export function HomePage() {
  return (
    <section className="space-y-2">
      <h1 className="font-heading text-2xl font-semibold">Home</h1>
      <p className="text-muted-foreground">Your timeline will appear here.</p>
      <ApiStatus />
    </section>
  )
}
