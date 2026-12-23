import { Injectable } from '@nestjs/common'
import {
  type DocumentSnapshot,
  FieldPath,
  FieldValue,
  Firestore,
  type FirestoreDataConverter,
  type Query,
  type QueryDocumentSnapshot,
  type Transaction,
} from 'firebase-admin/firestore'
import { isValidDocumentId } from '../firebase/firestore-document-id.js'
import { queryPages } from '../firebase/query-pages.js'
import { postHotScore } from '../posts/hot-score.js'
import { type PostCounts, type PostDocument } from '../posts/post.js'
import { type PostCursor } from '../posts/post-cursor.js'
import { POSTS_COLLECTION, postConverter } from '../posts/posts.repository.js'
import { type CommentDocument, type CommentResult, type CommentRecord, type CommentsSlice } from './comment.js'

const COMMENTS_COLLECTION = 'comments'
const MAX_TRANSACTION_WRITES = 500
const MAX_DELETABLE_REPLIES = MAX_TRANSACTION_WRITES - 2
const AUTHOR_DELETE_PAGE_SIZE = 20

type LargeThreadMode = 'refuse' | 'trim'

type CommentKind = 'reply' | 'top-level'

type OwnCommentCheck = CommentResult<{ post: PostDocument; comment: CommentDocument }>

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
    return { status: 'ok', value: { post, comment } }
  }

  async postExists(postId: string): Promise<boolean> {
    if (!isValidDocumentId(postId)) {
      return false
    }
    return (await this.postRef(postId).get()).exists
  }

  private async page(query: Query<CommentDocument>, limit: number, cursor: PostCursor | null): Promise<CommentsSlice> {
    const snapshot = await (cursor ? query.startAfter(cursor.createdAt, cursor.id) : query).limit(limit + 1).get()
    const page = snapshot.docs.slice(0, limit)
    const last = page.at(-1)
    return {
      comments: page.map(toComment).filter((comment) => comment !== null),
      nextCursor: snapshot.size > limit && last ? { createdAt: last.data().createdAt, id: last.id } : null,
    }
  }

  async findTopLevel(postId: string, limit: number, cursor: PostCursor | null): Promise<CommentsSlice> {
    if (!isValidDocumentId(postId)) {
      return { comments: [], nextCursor: null }
    }
    const query = this.comments(postId)
      .withConverter(commentConverter)
      .where('parentId', '==', null)
      .orderBy('createdAt', 'desc')
      .orderBy(FieldPath.documentId(), 'desc')
    return this.page(query, limit, cursor)
  }

  async findReplies(
    postId: string,
    commentId: string,
    limit: number,
    cursor: PostCursor | null,
  ): Promise<CommentResult<CommentsSlice>> {
    if (!isValidDocumentId(postId)) {
      return { status: 'post-not-found' }
    }
    if (!isValidDocumentId(commentId)) {
      return (await this.postExists(postId)) ? { status: 'comment-not-found' } : { status: 'post-not-found' }
    }
    const query = this.comments(postId)
      .withConverter(commentConverter)
      .where('parentId', '==', commentId)
      .orderBy('createdAt', 'asc')
      .orderBy(FieldPath.documentId(), 'asc')
    const [post, comment, slice] = await Promise.all([
      this.postRef(postId).get(),
      this.commentRef(postId, commentId).get(),
      this.page(query, limit, cursor),
    ])
    if (!post.exists) {
      return { status: 'post-not-found' }
    }
    const data = comment.data()
    if (!data || data.parentId !== null) {
      return { status: 'comment-not-found' }
    }
    return { status: 'ok', value: slice }
  }

  async create(
    postId: string,
    authorId: string,
    text: string,
    parentId: string | null,
  ): Promise<CommentResult<CommentRecord>> {
    if (!isValidDocumentId(postId)) {
      return { status: 'post-not-found' }
    }
    if (parentId !== null && !isValidDocumentId(parentId)) {
      return (await this.postExists(postId)) ? { status: 'comment-not-found' } : { status: 'post-not-found' }
    }
    const postRef = this.postRef(postId)
    const commentRef = this.comments(postId).doc()
    const outcome = await this.firestore.runTransaction(async (transaction): Promise<CommentResult<null>> => {
      const [postSnapshot, parentSnapshot] = await Promise.all([
        transaction.get(postRef),
        parentId === null ? null : transaction.get(this.commentRef(postId, parentId)),
      ])
      const post = postSnapshot.data()
      if (!post) {
        return { status: 'post-not-found' }
      }
      let thread: { id: string; comment: CommentDocument } | null = null
      if (parentSnapshot) {
        const parent = parentSnapshot.data()
        if (!parent) {
          return { status: 'comment-not-found' }
        }
        thread = { id: parentSnapshot.id, comment: parent }
        if (parent.parentId !== null) {
          const root = (await transaction.get(this.commentRef(postId, parent.parentId))).data()
          if (!root || root.parentId !== null) {
            return { status: 'comment-not-found' }
          }
          thread = { id: parent.parentId, comment: root }
        }
      }
      const counts: PostCounts = {
        likesCount: post.likesCount,
        dislikesCount: post.dislikesCount,
        commentsCount: Math.max(post.commentsCount, 0) + 1,
      }
      transaction.create(commentRef, {
        authorId,
        text,
        parentId: thread?.id ?? null,
        repliesCount: 0,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      })
      if (thread) {
        transaction.update(this.comments(postId).doc(thread.id), {
          repliesCount: Math.max(thread.comment.repliesCount, 0) + 1,
        })
      }
      transaction.update(this.firestore.collection(POSTS_COLLECTION).doc(postId), {
        commentsCount: counts.commentsCount,
        hotScore: postHotScore(counts, post.createdAt),
      })
      return { status: 'ok', value: null }
    })
    if (outcome.status !== 'ok') {
      return outcome
    }
    const comment = toComment(await commentRef.withConverter(commentConverter).get())
    if (!comment) {
      throw new Error(`Comment ${commentRef.id} is missing`)
    }
    return { status: 'ok', value: comment }
  }

  async update(
    postId: string,
    commentId: string,
    authorId: string,
    text: string,
  ): Promise<CommentResult<CommentRecord>> {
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

  async delete(postId: string, commentId: string, authorId: string): Promise<CommentResult<null>> {
    if (!isValidDocumentId(postId)) {
      return { status: 'post-not-found' }
    }
    if (!isValidDocumentId(commentId)) {
      return (await this.postExists(postId)) ? { status: 'comment-not-found' } : { status: 'post-not-found' }
    }
    const result = await this.deleteOrTrim(postId, commentId, authorId, 'refuse')
    return result.status === 'ok' ? { status: 'ok', value: null } : result
  }

  async deleteByAuthor(authorId: string): Promise<number> {
    const replies = await this.deletePagesByAuthor(authorId, 'reply')
    const topLevel = await this.deletePagesByAuthor(authorId, 'top-level')
    return replies + topLevel
  }

  private async deletePagesByAuthor(authorId: string, kind: CommentKind): Promise<number> {
    const query = this.firestore
      .collectionGroup(COMMENTS_COLLECTION)
      .withConverter(commentConverter)
      .where('authorId', '==', authorId)
    let deleted = 0
    for await (const page of queryPages(query, AUTHOR_DELETE_PAGE_SIZE)) {
      const comments = page
        .filter((snapshot) => (snapshot.data().parentId === null) === (kind === 'top-level'))
        .map(toComment)
        .filter((comment) => comment !== null)
      const groups = kind === 'reply' ? [...Map.groupBy(comments, (comment) => comment.postId).values()] : [comments]
      const counts = await Promise.all(groups.map((group) => this.deleteInOrder(group)))
      deleted += counts.reduce((total, count) => total + count, 0)
    }
    return deleted
  }

  private async deleteInOrder(comments: CommentRecord[]): Promise<number> {
    let deleted = 0
    for (const comment of comments) {
      let result = await this.deleteOrTrim(comment.postId, comment.id, comment.authorId, 'trim')
      while (result.status === 'ok' && !result.value.deleted) {
        result = await this.deleteOrTrim(comment.postId, comment.id, comment.authorId, 'trim')
      }
      deleted += result.status === 'ok' ? 1 : 0
    }
    return deleted
  }

  private deleteOrTrim(
    postId: string,
    commentId: string,
    authorId: string,
    largeThreadMode: LargeThreadMode,
  ): Promise<CommentResult<{ deleted: boolean }>> {
    return this.firestore.runTransaction(async (transaction): Promise<CommentResult<{ deleted: boolean }>> => {
      const check = await this.readOwnComment(transaction, postId, commentId, authorId)
      if (check.status !== 'ok') {
        return check
      }
      const { post, comment } = check.value
      const commentRef = this.comments(postId).doc(commentId)
      let deleted = true
      let removedReplies = 0
      if (comment.parentId === null) {
        const replies = await transaction.get(
          this.comments(postId)
            .where('parentId', '==', commentId)
            .select()
            .limit(MAX_DELETABLE_REPLIES + 1),
        )
        deleted = replies.size <= MAX_DELETABLE_REPLIES
        if (!deleted && largeThreadMode === 'refuse') {
          return { status: 'thread-too-large', maxReplies: MAX_DELETABLE_REPLIES }
        }
        const removable = replies.docs.slice(0, MAX_DELETABLE_REPLIES)
        for (const reply of removable) {
          transaction.delete(reply.ref)
        }
        removedReplies = removable.length
      } else {
        const threadRef = this.commentRef(postId, comment.parentId)
        const thread = (await transaction.get(threadRef)).data()
        if (thread) {
          transaction.update(threadRef, { repliesCount: Math.max(thread.repliesCount - 1, 0) })
        }
      }
      const counts: PostCounts = {
        likesCount: post.likesCount,
        dislikesCount: post.dislikesCount,
        commentsCount: Math.max(post.commentsCount - removedReplies - (deleted ? 1 : 0), 0),
      }
      if (deleted) {
        transaction.delete(commentRef)
      } else {
        transaction.update(commentRef, { repliesCount: Math.max(comment.repliesCount - removedReplies, 0) })
      }
      transaction.update(this.firestore.collection(POSTS_COLLECTION).doc(postId), {
        commentsCount: counts.commentsCount,
        hotScore: postHotScore(counts, post.createdAt),
      })
      return { status: 'ok', value: { deleted } }
    })
  }
}
