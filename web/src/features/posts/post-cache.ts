import type { InfiniteData, Query, QueryClient, QueryKey, SetDataOptions } from '@tanstack/react-query'
import { feedQueryKey } from './feed-query'
import { type Post, type PostAuthor, postQueryKey } from './post-query'
import { type PostPage, userPostsQueryKey } from './user-posts-query'

export type PostRef = Pick<Post, 'id' | 'author'>

type PostListData = InfiniteData<PostPage>

function isPostListData(data: unknown): data is PostListData {
  if (typeof data !== 'object' || data === null || !('pages' in data) || !Array.isArray(data.pages)) return false
  return data.pages.every(
    (page: unknown) => typeof page === 'object' && page !== null && 'items' in page && Array.isArray(page.items),
  )
}

function containsItem(query: Query, matches: (item: PostRef) => boolean): boolean {
  const { data } = query.state
  return isPostListData(data) && data.pages.some((page) => page.items.some(matches))
}

async function cancelLists(queryClient: QueryClient, matches: (item: PostRef) => boolean): Promise<QueryKey[]> {
  const queryKeys = queryClient
    .getQueryCache()
    .findAll({ predicate: (query) => containsItem(query, matches) })
    .map((query) => query.queryKey)
  await Promise.all(queryKeys.map((queryKey) => queryClient.cancelQueries({ queryKey, exact: true })))
  return queryKeys
}

function updatePostLists(
  queryClient: QueryClient,
  queryKeys: QueryKey[],
  updateItems: (items: Post[]) => Post[],
  options?: SetDataOptions,
): void {
  for (const queryKey of queryKeys) {
    const updateData = (data: unknown) => {
      if (!isPostListData(data)) return data
      return { ...data, pages: data.pages.map((page) => ({ ...page, items: updateItems(page.items) })) }
    }
    queryClient.setQueryData(queryKey, updateData, options)
  }
}

async function writePost(
  queryClient: QueryClient,
  id: string,
  update: (post: Post | undefined) => Post | undefined,
  shouldWrite: () => boolean,
): Promise<boolean> {
  const [queryKeys] = await Promise.all([
    cancelLists(queryClient, (item) => item.id === id),
    queryClient.cancelQueries({ queryKey: postQueryKey(id), exact: true }),
  ])
  if (!shouldWrite()) return false
  queryClient.setQueryData<Post>(postQueryKey(id), update)
  updatePostLists(queryClient, queryKeys, (items) =>
    items.map((item) => (item.id === id ? (update(item) ?? item) : item)),
  )
  return true
}

export async function addPostToFeed(queryClient: QueryClient, post: Post): Promise<void> {
  await queryClient.cancelQueries({ queryKey: feedQueryKey, exact: true })
  if (!queryClient.getQueryData(feedQueryKey)) {
    void queryClient.invalidateQueries({ queryKey: feedQueryKey, exact: true })
    return
  }
  queryClient.setQueryData<PostListData>(feedQueryKey, (data) => {
    if (!data) return data
    const [first, ...rest] = data.pages.map((page) => ({
      ...page,
      items: page.items.filter((item) => item.id !== post.id),
    }))
    return { ...data, pages: [{ ...first, items: [post, ...first.items] }, ...rest] }
  })
}

export async function removePostFromCaches(queryClient: QueryClient, { id, author }: PostRef): Promise<void> {
  const queryKeys = await cancelLists(queryClient, (item) => item.id === id)
  updatePostLists(queryClient, queryKeys, (items) => items.filter((item) => item.id !== id))
  queryClient.removeQueries({ queryKey: postQueryKey(id) })
  for (const queryKey of [...queryKeys, userPostsQueryKey(author.uid)]) {
    void queryClient.invalidateQueries({ queryKey, exact: true })
  }
}

export async function setPostInCaches(
  queryClient: QueryClient,
  post: Post,
  shouldWrite = () => true,
): Promise<boolean> {
  return writePost(queryClient, post.id, () => post, shouldWrite)
}

export async function updatePostInCaches(
  queryClient: QueryClient,
  id: string,
  update: (post: Post) => Post,
  shouldWrite = () => true,
): Promise<boolean> {
  return writePost(queryClient, id, (post) => post && update(post), shouldWrite)
}

function currentAge(queryClient: QueryClient, queryKey: QueryKey) {
  const state = queryClient.getQueryState(queryKey)
  return { updatedAt: state?.isInvalidated ? 0 : state?.dataUpdatedAt }
}

export async function setAuthorInPostsAndComments(queryClient: QueryClient, author: PostAuthor): Promise<void> {
  const isByAuthor = (item: PostRef) => item.author.uid === author.uid
  const withAuthor = <T extends PostRef>(item: T): T => (isByAuthor(item) ? { ...item, author } : item)
  const postKeys = queryClient
    .getQueriesData<Post>({ queryKey: ['posts'], predicate: ({ queryKey }) => queryKey.length === 2 })
    .flatMap(([queryKey, post]) => (post && isByAuthor(post) ? [queryKey] : []))
  const [listKeys] = await Promise.all([
    cancelLists(queryClient, isByAuthor),
    ...postKeys.map((queryKey) => queryClient.cancelQueries({ queryKey, exact: true })),
  ])
  for (const queryKey of postKeys) {
    queryClient.setQueryData<Post>(queryKey, (post) => post && withAuthor(post), currentAge(queryClient, queryKey))
  }
  for (const queryKey of listKeys) {
    updatePostLists(queryClient, [queryKey], (items) => items.map(withAuthor), currentAge(queryClient, queryKey))
  }
}
