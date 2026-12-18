import { type InfiniteData, type QueryClient, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { isPostNotFoundError, type Post, postQueryKey } from './post-query'
import { type PostPage, userPostsQueryKey } from './user-posts-query'

export type DeletedPost = Pick<Post, 'id' | 'author'>

type UseDeletePostOptions = {
  onDeleted?: (post: DeletedPost) => void
}

export async function deletePost(post: DeletedPost): Promise<DeletedPost> {
  try {
    await api.del(`/posts/${encodeURIComponent(post.id)}`)
  } catch (error) {
    if (!isPostNotFoundError(error)) throw error
  }
  return post
}

async function removeDeletedPost(queryClient: QueryClient, { id, author }: DeletedPost): Promise<void> {
  const listKey = userPostsQueryKey(author.uid)
  await queryClient.cancelQueries({ queryKey: listKey })
  queryClient.setQueryData<InfiniteData<PostPage, string | null>>(listKey, (data) => {
    if (!data) return data
    return {
      ...data,
      pages: data.pages.map((page) => ({ ...page, items: page.items.filter((item) => item.id !== id) })),
    }
  })
  queryClient.removeQueries({ queryKey: postQueryKey(id), exact: true })
  void queryClient.invalidateQueries({ queryKey: listKey })
}

export function useDeletePost({ onDeleted }: UseDeletePostOptions = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deletePost,
    onSuccess: async (post) => {
      await removeDeletedPost(queryClient, post)
      onDeleted?.(post)
    },
  })
}
