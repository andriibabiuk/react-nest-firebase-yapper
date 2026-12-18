import { Injectable } from '@nestjs/common'
import {
  type DocumentSnapshot,
  FieldPath,
  FieldValue,
  Firestore,
  type FirestoreDataConverter,
  type QueryDocumentSnapshot,
} from 'firebase-admin/firestore'
import { isValidDocumentId } from '../firebase/firestore-document-id.js'
import { EMPTY_POST_COUNTS, hotScore } from './hot-score.js'
import { type PostCursor } from './post-cursor.js'
import { type NewPost, type PostChanges, type PostDocument, type PostMutationResult, type PostRecord } from './post.js'

const POSTS_COLLECTION = 'posts'
const MILLISECONDS_PER_SECOND = 1000

export interface PostsSlice {
  posts: PostRecord[]
  nextCursor: PostCursor | null
}

const postConverter: FirestoreDataConverter<PostDocument> = {
  toFirestore: (post) => post,
  fromFirestore: (snapshot: QueryDocumentSnapshot) => snapshot.data() as PostDocument,
}

function toPost(snapshot: DocumentSnapshot<PostDocument>): PostRecord | null {
  const data = snapshot.data()
  if (!data) {
    return null
  }
  return {
    id: snapshot.id,
    authorId: data.authorId,
    title: data.title,
    text: data.text,
    imagePath: data.imagePath,
    likesCount: data.likesCount,
    dislikesCount: data.dislikesCount,
    commentsCount: data.commentsCount,
    hotScore: data.hotScore,
    createdAt: data.createdAt.toDate().toISOString(),
    updatedAt: data.updatedAt.toDate().toISOString(),
  }
}

@Injectable()
export class PostsRepository {
  constructor(private readonly firestore: Firestore) {}

  private collection() {
    return this.firestore.collection(POSTS_COLLECTION)
  }

  private doc(id: string) {
    return this.collection().withConverter(postConverter).doc(id)
  }

  async findById(id: string): Promise<PostRecord | null> {
    if (!isValidDocumentId(id)) {
      return null
    }
    return toPost(await this.doc(id).get())
  }

  async findByAuthor(authorId: string, limit: number, cursor: PostCursor | null): Promise<PostsSlice> {
    let query = this.collection()
      .withConverter(postConverter)
      .where('authorId', '==', authorId)
      .orderBy('createdAt', 'desc')
      .orderBy(FieldPath.documentId(), 'desc')
    if (cursor) {
      query = query.startAfter(cursor.createdAt, cursor.id)
    }
    const snapshot = await query.limit(limit + 1).get()
    const page = snapshot.docs.slice(0, limit)
    const last = page.at(-1)
    return {
      posts: page.map(toPost).filter((post) => post !== null),
      nextCursor: snapshot.size > limit && last ? { createdAt: last.data().createdAt, id: last.id } : null,
    }
  }

  async create(authorId: string, post: NewPost): Promise<PostRecord> {
    const ref = this.collection().doc()
    await ref.create({
      authorId,
      title: post.title,
      text: post.text,
      imagePath: null,
      ...EMPTY_POST_COUNTS,
      hotScore: hotScore(EMPTY_POST_COUNTS, Date.now() / MILLISECONDS_PER_SECOND),
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })
    const created = await this.findById(ref.id)
    if (!created) {
      throw new Error(`Post ${ref.id} is missing`)
    }
    return created
  }

  async update(id: string, authorId: string, changes: PostChanges): Promise<PostMutationResult<PostRecord>> {
    if (!isValidDocumentId(id)) {
      return { status: 'not-found' }
    }
    const ref = this.doc(id)
    const outcome = await this.firestore.runTransaction(async (transaction) => {
      const current = (await transaction.get(ref)).data()
      if (!current) {
        return 'not-found' as const
      }
      if (current.authorId !== authorId) {
        return 'forbidden' as const
      }
      transaction.update(this.collection().doc(id), {
        ...(changes.title !== undefined && { title: changes.title }),
        ...(changes.text !== undefined && { text: changes.text }),
        updatedAt: FieldValue.serverTimestamp(),
      })
      return 'ok' as const
    })
    if (outcome !== 'ok') {
      return { status: outcome }
    }
    const updated = await this.findById(id)
    return updated ? { status: 'ok', value: updated } : { status: 'not-found' }
  }

  async delete(id: string, authorId: string): Promise<PostMutationResult<void>> {
    if (!isValidDocumentId(id)) {
      return { status: 'not-found' }
    }
    const ref = this.collection().doc(id)
    const snapshot = await ref.get()
    if (!snapshot.exists) {
      return { status: 'not-found' }
    }
    if (snapshot.get('authorId') !== authorId) {
      return { status: 'forbidden' }
    }
    await this.firestore.recursiveDelete(ref)
    return { status: 'ok', value: undefined }
  }
}
