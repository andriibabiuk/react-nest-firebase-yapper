import type { InfiniteData, Query, QueryClient } from '@tanstack/react-query'
import { postQueryKey } from '@/features/posts/post-query'
import { type Comment, type CommentPage, commentRepliesQueryKey } from './comments-query'

export type CommentRef = Pick<Comment, 'id' | 'postId' | 'parentId'>

type CommentListData = InfiniteData<CommentPage>

function isCommentListData(data: unknown): data is CommentListData {
  if (typeof data !== 'object' || data === null || !('pages' in data) || !Array.isArray(data.pages)) return false
  return data.pages.every(
    (page: unknown) => typeof page === 'object' && page !== null && 'items' in page && Array.isArray(page.items),
  )
}

function containsComment(query: Query, ids: string[]): boolean {
  const { data } = query.state
  return isCommentListData(data) && data.pages.some((page) => page.items.some((item) => ids.includes(item.id)))
}

function withoutComment(items: Comment[], { id, parentId }: CommentRef): Comment[] {
  return items.flatMap((item) => {
    if (item.id === id) return []
    if (item.id !== parentId) return [item]
    return [{ ...item, repliesCount: Math.max(item.repliesCount - 1, 0) }]
  })
}

async function updateCommentLists(
  queryClient: QueryClient,
  postId: string,
  ids: string[],
  updateItems: (items: Comment[]) => Comment[],
): Promise<void> {
  const queryKeys = queryClient
    .getQueryCache()
    .findAll({ queryKey: postQueryKey(postId), predicate: (query) => containsComment(query, ids) })
    .map((query) => query.queryKey)
  await Promise.all(queryKeys.map((queryKey) => queryClient.cancelQueries({ queryKey, exact: true })))
  for (const queryKey of queryKeys) {
    queryClient.setQueryData(queryKey, (data: unknown) => {
      if (!isCommentListData(data)) return data
      return { ...data, pages: data.pages.map((page) => ({ ...page, items: updateItems(page.items) })) }
    })
  }
}

export async function removeCommentFromCaches(queryClient: QueryClient, comment: CommentRef): Promise<void> {
  const ids = comment.parentId ? [comment.id, comment.parentId] : [comment.id]
  await updateCommentLists(queryClient, comment.postId, ids, (items) => withoutComment(items, comment))
  if (comment.parentId === null)
    queryClient.removeQueries({ queryKey: commentRepliesQueryKey(comment.postId, comment.id) })
}

export async function setCommentInCaches(queryClient: QueryClient, comment: Comment): Promise<void> {
  await updateCommentLists(queryClient, comment.postId, [comment.id], (items) =>
    items.map((item) => (item.id === comment.id ? comment : item)),
  )
}
