import { Feed } from '@/features/posts/components/feed'
import { PostComposer } from '@/features/posts/components/post-composer'

export function HomePage() {
  return (
    <section className="flex flex-col gap-6">
      <title>Yapper</title>
      <h1 className="font-heading text-2xl font-semibold">Home</h1>
      <PostComposer />
      <Feed />
    </section>
  )
}
