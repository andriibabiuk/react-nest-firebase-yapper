import type { InfiniteData, QueryClient } from '@tanstack/react-query'
import { type Post, postQueryKey } from './post-query'
import { type PostPage, userPostsQueryKey } from './user-posts-query'

export type PostRef = Pick<Post, 'id' | 'author'>

type UserPostsData = InfiniteData<PostPage, string | null>

async function updateUserPosts(
  queryClient: QueryClient,
  authorId: string,
  updateItems: (items: Post[]) => Post[],
): Promise<void> {
  const queryKey = userPostsQueryKey(authorId)
  await queryClient.cancelQueries({ queryKey })
  queryClient.setQueryData<UserPostsData>(queryKey, (data) => {
    if (!data) return data
    return { ...data, pages: data.pages.map((page) => ({ ...page, items: updateItems(page.items) })) }
  })
}

export async function removePostFromCaches(queryClient: QueryClient, { id, author }: PostRef): Promise<void> {
  await updateUserPosts(queryClient, author.uid, (items) => items.filter((item) => item.id !== id))
  queryClient.removeQueries({ queryKey: postQueryKey(id), exact: true })
  void queryClient.invalidateQueries({ queryKey: userPostsQueryKey(author.uid) })
}

export async function setPostInCaches(queryClient: QueryClient, post: Post): Promise<void> {
  await queryClient.cancelQueries({ queryKey: postQueryKey(post.id), exact: true })
  queryClient.setQueryData(postQueryKey(post.id), post)
  await updateUserPosts(queryClient, post.author.uid, (items) =>
    items.map((item) => (item.id === post.id ? post : item)),
  )
}
