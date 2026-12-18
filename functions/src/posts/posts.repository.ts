import { Injectable } from '@nestjs/common'
import {
  type DocumentSnapshot,
  FieldValue,
  Firestore,
  type FirestoreDataConverter,
  type QueryDocumentSnapshot,
} from 'firebase-admin/firestore'
import { isValidDocumentId } from '../firebase/firestore-document-id.js'
import { EMPTY_POST_COUNTS, hotScore } from './hot-score.js'
import { type NewPost, type PostDocument, type PostRecord } from './post.js'

const POSTS_COLLECTION = 'posts'
const MILLISECONDS_PER_SECOND = 1000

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
}
