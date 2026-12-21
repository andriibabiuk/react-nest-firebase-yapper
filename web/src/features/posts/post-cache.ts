import type { InfiniteData, Query, QueryClient, QueryKey } from '@tanstack/react-query'
import { type Post, postQueryKey } from './post-query'
import { type PostPage, userPostsQueryKey } from './user-posts-query'

export type PostRef = Pick<Post, 'id' | 'author'>

type PostListData = InfiniteData<PostPage>

function isPostListData(data: unknown): data is PostListData {
  if (typeof data !== 'object' || data === null || !('pages' in data) || !Array.isArray(data.pages)) return false
  return data.pages.every(
    (page: unknown) => typeof page === 'object' && page !== null && 'items' in page && Array.isArray(page.items),
  )
}

function containsPost(query: Query, id: string): boolean {
  const { data } = query.state
  return isPostListData(data) && data.pages.some((page) => page.items.some((item) => item.id === id))
}

async function updatePostLists(
  queryClient: QueryClient,
  id: string,
  updateItems: (items: Post[]) => Post[],
): Promise<QueryKey[]> {
  const queryKeys = queryClient
    .getQueryCache()
    .findAll({ predicate: (query) => containsPost(query, id) })
    .map((query) => query.queryKey)
  await Promise.all(queryKeys.map((queryKey) => queryClient.cancelQueries({ queryKey, exact: true })))
  for (const queryKey of queryKeys) {
    queryClient.setQueryData(queryKey, (data: unknown) => {
      if (!isPostListData(data)) return data
      return { ...data, pages: data.pages.map((page) => ({ ...page, items: updateItems(page.items) })) }
    })
  }
  return queryKeys
}

export async function removePostFromCaches(queryClient: QueryClient, { id, author }: PostRef): Promise<void> {
  const queryKeys = await updatePostLists(queryClient, id, (items) => items.filter((item) => item.id !== id))
  queryClient.removeQueries({ queryKey: postQueryKey(id), exact: true })
  for (const queryKey of [...queryKeys, userPostsQueryKey(author.uid)]) {
    void queryClient.invalidateQueries({ queryKey, exact: true })
  }
}

export async function setPostInCaches(queryClient: QueryClient, post: Post): Promise<void> {
  await queryClient.cancelQueries({ queryKey: postQueryKey(post.id), exact: true })
  queryClient.setQueryData(postQueryKey(post.id), post)
  await updatePostLists(queryClient, post.id, (items) => items.map((item) => (item.id === post.id ? post : item)))
}
