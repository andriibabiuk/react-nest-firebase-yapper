import { Injectable } from '@nestjs/common'
import {
  type DocumentSnapshot,
  FieldValue,
  Firestore,
  type FirestoreDataConverter,
  type QueryDocumentSnapshot,
} from 'firebase-admin/firestore'
import { isValidDocumentId } from '../firebase/firestore-document-id.js'
import { queryPages } from '../firebase/query-pages.js'
import { postHotScore } from './hot-score.js'
import { type PostCounts, type PostMutationResult, type PostRecord } from './post.js'
import { type ReactionDocument, type ReactionType } from './post-reaction.js'
import { POSTS_COLLECTION, postConverter, toPostRecord } from './posts.repository.js'

const REACTIONS_COLLECTION = 'reactions'
const USER_DELETE_PAGE_SIZE = 20

const COUNT_FIELDS: Record<ReactionType, 'likesCount' | 'dislikesCount'> = {
  like: 'likesCount',
  dislike: 'dislikesCount',
}

const reactionConverter: FirestoreDataConverter<ReactionDocument> = {
  toFirestore: (reaction) => reaction,
  fromFirestore: (snapshot: QueryDocumentSnapshot) => snapshot.data() as ReactionDocument,
}

function countsAfterChange(counts: PostCounts, previous: ReactionType | null, next: ReactionType | null): PostCounts {
  const result: PostCounts = {
    likesCount: Math.max(counts.likesCount, 0),
    dislikesCount: Math.max(counts.dislikesCount, 0),
    commentsCount: counts.commentsCount,
  }
  if (previous !== null) {
    result[COUNT_FIELDS[previous]] = Math.max(result[COUNT_FIELDS[previous]] - 1, 0)
  }
  if (next !== null) {
    result[COUNT_FIELDS[next]] += 1
  }
  return result
}

@Injectable()
export class PostReactionsRepository {
  constructor(private readonly firestore: Firestore) {}

  private reactionsOf(postId: string) {
    return this.firestore.collection(POSTS_COLLECTION).doc(postId).collection(REACTIONS_COLLECTION)
  }

  private reactionDoc(postId: string, uid: string) {
    return this.reactionsOf(postId).withConverter(reactionConverter).doc(uid)
  }

  async findTypes(postIds: readonly string[], uid: string): Promise<Map<string, ReactionType>> {
    const ids = [...new Set(postIds)].filter(isValidDocumentId)
    if (ids.length === 0 || !isValidDocumentId(uid)) {
      return new Map()
    }
    const snapshots = (await this.firestore.getAll(
      ...ids.map((id) => this.reactionDoc(id, uid)),
    )) as DocumentSnapshot<ReactionDocument>[]
    const types = new Map<string, ReactionType>()
    for (const snapshot of snapshots) {
      const reaction = snapshot.data()
      const postId = snapshot.ref.parent.parent?.id
      if (reaction && postId !== undefined) {
        types.set(postId, reaction.type)
      }
    }
    return types
  }

  async set(postId: string, uid: string, type: ReactionType | null): Promise<PostMutationResult<PostRecord>> {
    if (!isValidDocumentId(postId) || !isValidDocumentId(uid)) {
      return { status: 'not-found' }
    }
    const postRef = this.firestore.collection(POSTS_COLLECTION).withConverter(postConverter).doc(postId)
    const reactionRef = this.reactionDoc(postId, uid)
    return this.firestore.runTransaction(async (transaction): Promise<PostMutationResult<PostRecord>> => {
      const [postSnapshot, reactionSnapshot] = await Promise.all([
        transaction.get(postRef),
        transaction.get(reactionRef),
      ])
      const post = postSnapshot.data()
      if (!post) {
        return { status: 'not-found' }
      }
      const previous = reactionSnapshot.data()?.type ?? null
      if (previous === type) {
        return { status: 'ok', value: toPostRecord(postId, post) }
      }
      const counts = countsAfterChange(post, previous, type)
      const score = postHotScore(counts, post.createdAt)
      transaction.update(this.firestore.collection(POSTS_COLLECTION).doc(postId), {
        likesCount: counts.likesCount,
        dislikesCount: counts.dislikesCount,
        hotScore: score,
      })
      const rawReactionRef = this.reactionsOf(postId).doc(uid)
      if (type === null) {
        transaction.delete(rawReactionRef)
      } else if (previous === null) {
        transaction.create(rawReactionRef, {
          uid,
          type,
          createdAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        })
      } else {
        transaction.update(rawReactionRef, { type, updatedAt: FieldValue.serverTimestamp() })
      }
      return { status: 'ok', value: toPostRecord(postId, { ...post, ...counts, hotScore: score }) }
    })
  }

  async deleteByUser(uid: string): Promise<number> {
    const query = this.firestore.collectionGroup(REACTIONS_COLLECTION).where('uid', '==', uid).select()
    let deleted = 0
    for await (const reactions of queryPages(query, USER_DELETE_PAGE_SIZE)) {
      const postIds = reactions.map((reaction) => reaction.ref.parent.parent?.id).filter((id) => id !== undefined)
      const results = await Promise.all(postIds.map((postId) => this.set(postId, uid, null)))
      deleted += results.filter((result) => result.status === 'ok').length
    }
    return deleted
  }
}
