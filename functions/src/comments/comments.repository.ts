import { Injectable } from '@nestjs/common'
import {
  type DocumentSnapshot,
  FieldPath,
  FieldValue,
  Firestore,
  type FirestoreDataConverter,
  type QueryDocumentSnapshot,
  type Transaction,
} from 'firebase-admin/firestore'
import { isValidDocumentId } from '../firebase/firestore-document-id.js'
import { postHotScore } from '../posts/hot-score.js'
import { type PostCounts, type PostDocument } from '../posts/post.js'
import { type PostCursor } from '../posts/post-cursor.js'
import { POSTS_COLLECTION, postConverter } from '../posts/posts.repository.js'
import { type CommentDocument, type CommentMutationResult, type CommentRecord, type CommentsSlice } from './comment.js'

const COMMENTS_COLLECTION = 'comments'

type OwnCommentCheck = CommentMutationResult<{ post: PostDocument }>

const commentConverter: FirestoreDataConverter<CommentDocument> = {
  toFirestore: (comment) => comment,
  fromFirestore: (snapshot: QueryDocumentSnapshot) => snapshot.data() as CommentDocument,
}

function toComment(snapshot: DocumentSnapshot<CommentDocument>): CommentRecord | null {
  const data = snapshot.data()
  const postId = snapshot.ref.parent.parent?.id
  if (!data || postId === undefined) {
    return null
  }
  return {
    id: snapshot.id,
    postId,
    authorId: data.authorId,
    text: data.text,
    parentId: data.parentId,
    repliesCount: data.repliesCount,
    createdAt: data.createdAt.toDate().toISOString(),
    updatedAt: data.updatedAt.toDate().toISOString(),
  }
}

@Injectable()
export class CommentsRepository {
  constructor(private readonly firestore: Firestore) {}

  private postRef(postId: string) {
    return this.firestore.collection(POSTS_COLLECTION).withConverter(postConverter).doc(postId)
  }

  private comments(postId: string) {
    return this.firestore.collection(POSTS_COLLECTION).doc(postId).collection(COMMENTS_COLLECTION)
  }

  private commentRef(postId: string, commentId: string) {
    return this.comments(postId).withConverter(commentConverter).doc(commentId)
  }

  private async readOwnComment(
    transaction: Transaction,
    postId: string,
    commentId: string,
    authorId: string,
  ): Promise<OwnCommentCheck> {
    const [postSnapshot, commentSnapshot] = await Promise.all([
      transaction.get(this.postRef(postId)),
      transaction.get(this.commentRef(postId, commentId)),
    ])
    const post = postSnapshot.data()
    if (!post) {
      return { status: 'post-not-found' }
    }
    const comment = commentSnapshot.data()
    if (!comment) {
      return { status: 'comment-not-found' }
    }
    if (comment.authorId !== authorId) {
      return { status: 'forbidden' }
    }
    return { status: 'ok', value: { post } }
  }

  async postExists(postId: string): Promise<boolean> {
    if (!isValidDocumentId(postId)) {
      return false
    }
    return (await this.postRef(postId).get()).exists
  }

  async findTopLevel(postId: string, limit: number, cursor: PostCursor | null): Promise<CommentsSlice> {
    if (!isValidDocumentId(postId)) {
      return { comments: [], nextCursor: null }
    }
    let query = this.comments(postId)
      .withConverter(commentConverter)
      .where('parentId', '==', null)
      .orderBy('createdAt', 'desc')
      .orderBy(FieldPath.documentId(), 'desc')
    if (cursor) {
      query = query.startAfter(cursor.createdAt, cursor.id)
    }
    const snapshot = await query.limit(limit + 1).get()
    const page = snapshot.docs.slice(0, limit)
    const last = page.at(-1)
    return {
      comments: page.map(toComment).filter((comment) => comment !== null),
      nextCursor: snapshot.size > limit && last ? { createdAt: last.data().createdAt, id: last.id } : null,
    }
  }

  async create(postId: string, authorId: string, text: string): Promise<CommentRecord | null> {
    if (!isValidDocumentId(postId)) {
      return null
    }
    const postRef = this.postRef(postId)
    const commentRef = this.comments(postId).doc()
    const created = await this.firestore.runTransaction(async (transaction) => {
      const post = (await transaction.get(postRef)).data()
      if (!post) {
        return false
      }
      const counts: PostCounts = {
        likesCount: post.likesCount,
        dislikesCount: post.dislikesCount,
        commentsCount: Math.max(post.commentsCount, 0) + 1,
      }
      transaction.create(commentRef, {
        authorId,
        text,
        parentId: null,
        repliesCount: 0,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      })
      transaction.update(this.firestore.collection(POSTS_COLLECTION).doc(postId), {
        commentsCount: counts.commentsCount,
        hotScore: postHotScore(counts, post.createdAt),
      })
      return true
    })
    if (!created) {
      return null
    }
    const comment = toComment(await commentRef.withConverter(commentConverter).get())
    if (!comment) {
      throw new Error(`Comment ${commentRef.id} is missing`)
    }
    return comment
  }

  async update(
    postId: string,
    commentId: string,
    authorId: string,
    text: string,
  ): Promise<CommentMutationResult<CommentRecord>> {
    if (!isValidDocumentId(postId)) {
      return { status: 'post-not-found' }
    }
    if (!isValidDocumentId(commentId)) {
      return (await this.postExists(postId)) ? { status: 'comment-not-found' } : { status: 'post-not-found' }
    }
    const outcome = await this.firestore.runTransaction(async (transaction) => {
      const check = await this.readOwnComment(transaction, postId, commentId, authorId)
      if (check.status === 'ok') {
        transaction.update(this.comments(postId).doc(commentId), { text, updatedAt: FieldValue.serverTimestamp() })
      }
      return check
    })
    if (outcome.status !== 'ok') {
      return outcome
    }
    const comment = toComment(await this.commentRef(postId, commentId).get())
    return comment ? { status: 'ok', value: comment } : { status: 'comment-not-found' }
  }

  async delete(postId: string, commentId: string, authorId: string): Promise<CommentMutationResult<null>> {
    if (!isValidDocumentId(postId)) {
      return { status: 'post-not-found' }
    }
    if (!isValidDocumentId(commentId)) {
      return (await this.postExists(postId)) ? { status: 'comment-not-found' } : { status: 'post-not-found' }
    }
    return this.firestore.runTransaction(async (transaction): Promise<CommentMutationResult<null>> => {
      const check = await this.readOwnComment(transaction, postId, commentId, authorId)
      if (check.status !== 'ok') {
        return check
      }
      const { post } = check.value
      const counts: PostCounts = {
        likesCount: post.likesCount,
        dislikesCount: post.dislikesCount,
        commentsCount: Math.max(post.commentsCount - 1, 0),
      }
      transaction.delete(this.comments(postId).doc(commentId))
      transaction.update(this.firestore.collection(POSTS_COLLECTION).doc(postId), {
        commentsCount: counts.commentsCount,
        hotScore: postHotScore(counts, post.createdAt),
      })
      return { status: 'ok', value: null }
    })
  }
}
