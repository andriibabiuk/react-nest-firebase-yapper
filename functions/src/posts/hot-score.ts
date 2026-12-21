import { type Timestamp } from 'firebase-admin/firestore'
import { type PostCounts } from './post.js'

const SCORE_SECONDS_PER_ORDER = 45000

export const MILLISECONDS_PER_SECOND = 1000

export const EMPTY_POST_COUNTS: PostCounts = { likesCount: 0, dislikesCount: 0, commentsCount: 0 }

export function hotScore(counts: PostCounts, createdAtSeconds: number): number {
  const interactions = counts.likesCount + counts.dislikesCount + counts.commentsCount
  return Math.log10(Math.max(interactions, 1)) + createdAtSeconds / SCORE_SECONDS_PER_ORDER
}

export function postHotScore(counts: PostCounts, createdAt: Timestamp): number {
  return hotScore(counts, createdAt.toMillis() / MILLISECONDS_PER_SECOND)
}
