import { useParams } from 'react-router'
import { PostDetail } from '@/features/posts/components/post-detail'
import { PostNotFound } from '@/features/posts/components/post-not-found'

export function PostPage() {
  const { id } = useParams()

  if (!id) return <PostNotFound />
  return <PostDetail key={id} postId={id} />
}
