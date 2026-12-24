import { Injectable } from '@nestjs/common'
import {
  type DocumentSnapshot,
  FieldPath,
  FieldValue,
  Firestore,
  type FirestoreDataConverter,
  GrpcStatus,
  type Query,
  type QueryDocumentSnapshot,
  Timestamp,
} from 'firebase-admin/firestore'
import { isValidDocumentId } from '../firebase/firestore-document-id.js'
import { EMPTY_POST_COUNTS, postHotScore } from './hot-score.js'
import { type HotPostCursor, type PostCursor } from './post-cursor.js'
import {
  type DeletedPost,
  type NewPost,
  type PostChanges,
  type PostDocument,
  type PostMutationResult,
  type PostRecord,
  type PostUpdate,
} from './post.js'
import { searchTokens } from './search-tokens.js'

export const POSTS_COLLECTION = 'posts'
const MAX_DELETE_ATTEMPTS = 5
const AUTHOR_DELETE_PAGE_SIZE = 10
const SEARCH_SCAN_BUDGET = 300
const SEARCH_BATCH_SIZE = 100

type PostContent = Omit<PostDocument, 'searchTokens'>

const POST_CONTENT_FIELDS = Object.keys({
  authorId: true,
  title: true,
  text: true,
  imagePath: true,
  likesCount: true,
  dislikesCount: true,
  commentsCount: true,
  hotScore: true,
  createdAt: true,
  updatedAt: true,
} satisfies Record<keyof PostContent, true>)

export interface PostsSlice<C = PostCursor> {
  posts: PostRecord[]
  nextCursor: C | null
}

function isFailedPrecondition(error: unknown): boolean {
  return (
    typeof error === 'object' && error !== null && (error as { code?: unknown }).code === GrpcStatus.FAILED_PRECONDITION
  )
}

export const postConverter: FirestoreDataConverter<PostDocument> = {
  toFirestore: (post) => post,
  fromFirestore: (snapshot: QueryDocumentSnapshot) => snapshot.data() as PostDocument,
}

const postContentConverter: FirestoreDataConverter<PostContent> = {
  toFirestore: (post) => post,
  fromFirestore: (snapshot: QueryDocumentSnapshot) => snapshot.data() as PostContent,
}

export function toPostRecord(id: string, data: PostContent): PostRecord {
  return {
    id,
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

function toPost(snapshot: DocumentSnapshot<PostContent>): PostRecord | null {
  const data = snapshot.data()
  return data ? toPostRecord(snapshot.id, data) : null
}

function toPostCursor(snapshot: QueryDocumentSnapshot<PostContent>): PostCursor {
  return { createdAt: snapshot.data().createdAt, id: snapshot.id }
}

function longestFirst(terms: readonly string[]): string[] {
  return terms.toSorted((a, b) => Array.from(b).length - Array.from(a).length)
}

@Injectable()
export class PostsRepository {
  constructor(private readonly firestore: Firestore) {}

  private collection() {
    return this.firestore.collection(POSTS_COLLECTION)
  }

  private contentQuery(): Query<PostContent> {
    return this.collection()
      .select(...POST_CONTENT_FIELDS)
      .withConverter(postContentConverter)
  }

  private doc(id: string) {
    return this.collection().withConverter(postConverter).doc(id)
  }

  async findById(id: string): Promise<PostRecord | null> {
    if (!isValidDocumentId(id)) {
      return null
    }
    const ref = this.collection().withConverter(postContentConverter).doc(id)
    const [snapshot] = await this.firestore.getAll(ref, { fieldMask: POST_CONTENT_FIELDS })
    return toPost(snapshot as DocumentSnapshot<PostContent>)
  }

  private async page<C>(
    query: Query<PostContent>,
    limit: number,
    after: unknown[] | null,
    toCursor: (last: QueryDocumentSnapshot<PostContent>) => C,
  ): Promise<PostsSlice<C>> {
    const snapshot = await (after ? query.startAfter(...after) : query).limit(limit + 1).get()
    const page = snapshot.docs.slice(0, limit)
    const last = page.at(-1)
    return {
      posts: page.map(toPost).filter((post) => post !== null),
      nextCursor: snapshot.size > limit && last ? toCursor(last) : null,
    }
  }

  findByAuthor(authorId: string, limit: number, cursor: PostCursor | null): Promise<PostsSlice> {
    const query = this.contentQuery()
      .where('authorId', '==', authorId)
      .orderBy('createdAt', 'desc')
      .orderBy(FieldPath.documentId(), 'desc')
    return this.page(query, limit, cursor && [cursor.createdAt, cursor.id], toPostCursor)
  }

  findHot(limit: number, cursor: HotPostCursor | null): Promise<PostsSlice<HotPostCursor>> {
    const query = this.contentQuery().orderBy('hotScore', 'desc').orderBy(FieldPath.documentId(), 'desc')
    return this.page(query, limit, cursor && [cursor.hotScore, cursor.id], (last) => ({
      hotScore: last.data().hotScore,
      id: last.id,
    }))
  }

  async search(terms: readonly string[], limit: number, cursor: PostCursor | null): Promise<PostsSlice> {
    if (terms.length === 0) {
      return { posts: [], nextCursor: null }
    }
    const [queriedTerm, ...otherTerms] = longestFirst(terms)
    const query = this.collection()
      .withConverter(postConverter)
      .where('searchTokens', 'array-contains', queriedTerm)
      .orderBy('createdAt', 'desc')
      .orderBy(FieldPath.documentId(), 'desc')
    const matches: QueryDocumentSnapshot<PostDocument>[] = []
    let scanned = 0
    let after = cursor
    let exhausted = false
    while (!exhausted && matches.length <= limit && scanned < SEARCH_SCAN_BUDGET) {
      const batchSize = Math.min(scanned === 0 ? limit + 1 : SEARCH_BATCH_SIZE, SEARCH_SCAN_BUDGET - scanned)
      const { docs } = await (after ? query.startAfter(after.createdAt, after.id) : query).limit(batchSize).get()
      for (const doc of docs) {
        const tokens = new Set(doc.data().searchTokens)
        if (otherTerms.every((term) => tokens.has(term))) {
          matches.push(doc)
        }
      }
      const lastScanned = docs.at(-1)
      after = lastScanned ? toPostCursor(lastScanned) : after
      scanned += docs.length
      exhausted = docs.length < batchSize
    }
    const page = matches.slice(0, limit)
    const posts = page.map((doc) => toPostRecord(doc.id, doc.data()))
    const lastMatch = page.at(-1)
    if (matches.length > limit && lastMatch) {
      return { posts, nextCursor: toPostCursor(lastMatch) }
    }
    return { posts, nextCursor: exhausted ? null : after }
  }

  async create(authorId: string, post: NewPost): Promise<PostRecord> {
    const ref = this.collection().doc()
    const now = Timestamp.now()
    await ref.create({
      authorId,
      title: post.title,
      text: post.text,
      imagePath: post.imagePath,
      ...EMPTY_POST_COUNTS,
      hotScore: postHotScore(EMPTY_POST_COUNTS, now),
      searchTokens: searchTokens(post),
      createdAt: now,
      updatedAt: now,
    })
    const created = await this.findById(ref.id)
    if (!created) {
      throw new Error(`Post ${ref.id} is missing`)
    }
    return created
  }

  async update(id: string, authorId: string, changes: PostChanges): Promise<PostMutationResult<PostUpdate>> {
    if (!isValidDocumentId(id)) {
      return { status: 'not-found' }
    }
    const ref = this.doc(id)
    const outcome = await this.firestore.runTransaction(async (transaction) => {
      const current = (await transaction.get(ref)).data()
      if (!current) {
        return { status: 'not-found' as const }
      }
      if (current.authorId !== authorId) {
        return { status: 'forbidden' as const }
      }
      const searchableTextChanged = changes.title !== undefined || changes.text !== undefined
      transaction.update(this.collection().doc(id), {
        ...(changes.title !== undefined && { title: changes.title }),
        ...(changes.text !== undefined && { text: changes.text }),
        ...(changes.imagePath !== undefined && { imagePath: changes.imagePath }),
        ...(searchableTextChanged && {
          searchTokens: searchTokens({ title: changes.title ?? current.title, text: changes.text ?? current.text }),
        }),
        updatedAt: FieldValue.serverTimestamp(),
      })
      return { status: 'ok' as const, previousImagePath: current.imagePath }
    })
    if (outcome.status !== 'ok') {
      return outcome
    }
    const updated = await this.findById(id)
    return updated
      ? { status: 'ok', value: { post: updated, previousImagePath: outcome.previousImagePath } }
      : { status: 'not-found' }
  }

  async delete(id: string, authorId: string): Promise<PostMutationResult<DeletedPost>> {
    if (!isValidDocumentId(id)) {
      return { status: 'not-found' }
    }
    const ref = this.doc(id)
    for (let attempt = 1; attempt <= MAX_DELETE_ATTEMPTS; attempt++) {
      const snapshot = await ref.get()
      const current = snapshot.data()
      if (!current || !snapshot.updateTime) {
        return { status: 'not-found' }
      }
      if (current.authorId !== authorId) {
        return { status: 'forbidden' }
      }
      for (const subcollection of await ref.listCollections()) {
        await this.firestore.recursiveDelete(subcollection)
      }
      try {
        await ref.delete({ lastUpdateTime: snapshot.updateTime })
        return { status: 'ok', value: { imagePath: current.imagePath } }
      } catch (error) {
        if (!isFailedPrecondition(error)) {
          throw error
        }
      }
    }
    throw new Error(`Post ${id} kept changing while being deleted`)
  }

  async deleteByAuthor(authorId: string): Promise<number> {
    const query = this.collection().where('authorId', '==', authorId).select().limit(AUTHOR_DELETE_PAGE_SIZE)
    let deleted = 0
    let page = await query.get()
    while (!page.empty) {
      const results = await Promise.all(page.docs.map((post) => this.delete(post.id, authorId)))
      deleted += results.filter((result) => result.status === 'ok').length
      page = await query.get()
    }
    return deleted
  }
}
