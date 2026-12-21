import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { api } from '@/lib/api'
import { type PostRef, removePostFromCaches, setPostInCaches, updatePostInCaches } from './post-cache'
import { type Post, type ReactionType, fetchPost, isPostNotFoundError, postQueryKey } from './post-query'

const COUNT_KEYS = { like: 'likesCount', dislike: 'dislikesCount' } as const satisfies Record<ReactionType, keyof Post>

const postsNeedingResync = new Set<string>()

export function postReactionMutationKey(id: string) {
  return ['posts', id, 'reaction'] as const
}

export function withReaction(post: Post, type: ReactionType | null): Post {
  const previous = post.myReaction
  if (previous === type) return post
  const counts = { likesCount: post.likesCount, dislikesCount: post.dislikesCount }
  if (previous) counts[COUNT_KEYS[previous]] = Math.max(counts[COUNT_KEYS[previous]] - 1, 0)
  if (type) counts[COUNT_KEYS[type]] += 1
  return { ...post, ...counts, myReaction: type }
}

export async function savePostReaction(id: string, type: ReactionType | null): Promise<Post | null> {
  const path = `/posts/${encodeURIComponent(id)}/reaction`
  if (type) return api.put<Post>(path, { type })
  await api.del(path)
  return null
}

export function usePostReaction(post: PostRef) {
  const queryClient = useQueryClient()
  const [failed, setFailed] = useState(false)
  const mutationKey = postReactionMutationKey(post.id)

  const isLastPending = () => queryClient.isMutating({ mutationKey }) === 1

  const resync = async () => {
    try {
      const fresh = await fetchPost(post.id)
      if (await setPostInCaches(queryClient, fresh, isLastPending)) postsNeedingResync.delete(post.id)
    } catch (error) {
      postsNeedingResync.delete(post.id)
      if (isPostNotFoundError(error)) return removePostFromCaches(queryClient, post)
      void queryClient.invalidateQueries({ queryKey: postQueryKey(post.id), exact: true })
    }
  }

  const mutation = useMutation({
    mutationKey,
    scope: { id: `post-reaction:${post.id}` },
    mutationFn: (type: ReactionType | null) => savePostReaction(post.id, type),
    onMutate: async (type) => {
      setFailed(false)
      await updatePostInCaches(queryClient, post.id, (current) => withReaction(current, type))
    },
    onSuccess: async (updated) => {
      if (!updated) return
      if (await setPostInCaches(queryClient, updated, isLastPending)) postsNeedingResync.delete(post.id)
    },
    onError: async (error) => {
      if (!isPostNotFoundError(error)) {
        postsNeedingResync.add(post.id)
        setFailed(true)
        return
      }
      postsNeedingResync.delete(post.id)
      await removePostFromCaches(queryClient, post)
    },
    onSettled: async () => {
      if (isLastPending() && postsNeedingResync.has(post.id)) await resync()
    },
  })

  return { mutate: mutation.mutate, failed }
}
