import { ApiStatus } from '@/features/health/components/api-status'
import { PostComposer } from '@/features/posts/components/post-composer'

export function HomePage() {
  return (
    <section className="flex flex-col gap-6">
      <h1 className="font-heading text-2xl font-semibold">Home</h1>
      <PostComposer />
      <div className="space-y-2">
        <p className="text-muted-foreground">Your timeline will appear here.</p>
        <ApiStatus />
      </div>
    </section>
  )
}
